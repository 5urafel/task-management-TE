import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Category } from '../categories/schemas/category.schema.js';
import {
  dayRange,
  weekRange,
  yearRange,
  type DateRange,
} from '../common/utils/date.util.js';
import type {
  CreateSubtaskDto,
  CreateTaskDto,
  DateQueryDto,
  ListQueryDto,
  UpdateSubtaskDto,
  UpdateTaskDto,
  WeekQueryDto,
  YearQueryDto,
} from './dto/task.schemas.js';
import { Priority, Task } from './schemas/task.schema.js';

const PRIORITY_RANK: Record<Priority, number> = { low: 1, medium: 2, high: 3 };

// Escapes characters that have a special meaning in a regular expression,
// so a search for "a.b" or "(" is treated as plain text.
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class TasksService {
  constructor(
    @InjectModel(Task.name) private readonly taskModel: Model<Task>,
    @InjectModel(Category.name) private readonly categoryModel: Model<Category>,
    private readonly config: ConfigService,
  ) {}

  private get zone(): string {
    return this.config.get<string>('APP_TIMEZONE', 'Africa/Addis_Ababa');
  }

  // ---------------- Queries ----------------

  list(userId: string, q: ListQueryDto) {
    return this.find(userId, q);
  }

  listWeek(userId: string, q: WeekQueryDto) {
    return this.find(userId, q, weekRange(this.zone, q.date));
  }

  listYear(userId: string, q: YearQueryDto) {
    return this.find(userId, q, yearRange(this.zone, q.year));
  }

  listDate(userId: string, q: DateQueryDto) {
    return this.find(userId, q, dayRange(this.zone, q.date));
  }

  private find(userId: string, q: ListQueryDto, range?: DateRange) {
    return this.taskModel
      .find(this.buildFilter(userId, q, range))
      .sort(this.buildSort(q))
      .lean();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private buildFilter(
    userId: string,
    q: ListQueryDto,
    range?: DateRange,
  ): Record<string, any> {
    // userId comes from the JWT (never from the query string) and is always part of the filter.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = { userId: new Types.ObjectId(userId) };

    if (q.search)
      filter.title = { $regex: escapeRegex(q.search), $options: 'i' };
    if (q.status) filter.status = q.status;
    if (q.priority) filter.priority = q.priority;
    if (q.categoryId) {
      // categoryId: null also matches tasks that have no categoryId field at all
      filter.categoryId =
        q.categoryId === 'none' ? null : new Types.ObjectId(q.categoryId);
    }
    // All date filters use the DEADLINE, never createdAt.
    if (range) filter.deadline = { $gte: range.start, $lt: range.end };

    return filter;
  }

  private buildSort(q: ListQueryDto): Record<string, 1 | -1> {
    const dir = q.order === 'desc' ? -1 : 1;
    return q.sortBy === 'priority'
      ? { priorityRank: dir, deadline: 1, _id: 1 } // ties: earliest deadline first
      : { deadline: dir, _id: 1 }; // _id keeps the order stable for equal deadlines
  }

  // ---------------- Tasks ----------------

  async findOne(userId: string, id: string) {
    const task = await this.taskModel.findOne({ _id: id, userId }).lean();
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async create(userId: string, dto: CreateTaskDto) {
    if (dto.categoryId) await this.assertCategoryOwned(userId, dto.categoryId);

    const task = await this.taskModel.create({
      userId: new Types.ObjectId(userId),
      title: dto.title,
      description: dto.description,
      priority: dto.priority,
      priorityRank: PRIORITY_RANK[dto.priority],
      status: dto.status,
      deadline: dto.deadline,
      categoryId: dto.categoryId ? new Types.ObjectId(dto.categoryId) : null,
    });
    return task.toObject();
  }

  async update(userId: string, id: string, dto: UpdateTaskDto) {
    const current = await this.taskModel
      .findOne({ _id: id, userId })
      .select('deadline')
      .lean();
    if (!current) throw new NotFoundException('Task not found');

    if (dto.categoryId) await this.assertCategoryOwned(userId, dto.categoryId);

    const set: Record<string, unknown> = { ...dto };
    if (dto.priority) set.priorityRank = PRIORITY_RANK[dto.priority];

    // New deadline = the task is eligible for a reminder again.
    if (dto.deadline && dto.deadline.getTime() !== current.deadline.getTime()) {
      set.reminderSentAt = null;
    }

    const updated = await this.taskModel
      .findOneAndUpdate(
        { _id: id, userId },
        { $set: set },
        { new: true, runValidators: true },
      )
      .lean();
    if (!updated) throw new NotFoundException('Task not found');
    return updated;
  }

  async remove(userId: string, id: string) {
    const result = await this.taskModel.deleteOne({ _id: id, userId });
    if (result.deletedCount === 0)
      throw new NotFoundException('Task not found');
    return { message: 'Task deleted' };
  }

  // ---------------- Subtasks (all return the updated task) ----------------

  async addSubtask(userId: string, id: string, dto: CreateSubtaskDto) {
    const task = await this.taskModel
      .findOneAndUpdate(
        { _id: id, userId },
        { $push: { subtasks: { title: dto.title, done: false } } },
        { returnDocument: 'after' },
      )
      .lean();
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async updateSubtask(
    userId: string,
    id: string,
    subId: string,
    dto: UpdateSubtaskDto,
  ) {
    const set: Record<string, unknown> = {};
    if (dto.title !== undefined) set['subtasks.$[s].title'] = dto.title;
    if (dto.done !== undefined) set['subtasks.$[s].done'] = dto.done;

    const task = await this.taskModel
      .findOneAndUpdate(
        { _id: id, userId, 'subtasks._id': subId },
        { $set: set },
        { new: true, arrayFilters: [{ 's._id': new Types.ObjectId(subId) }] },
      )
      .lean();
    if (!task) throw new NotFoundException('Task or subtask not found');
    return task;
  }

  async removeSubtask(userId: string, id: string, subId: string) {
    const task = await this.taskModel
      .findOneAndUpdate(
        { _id: id, userId, 'subtasks._id': subId },
        { $pull: { subtasks: { _id: new Types.ObjectId(subId) } } },
        { new: true },
      )
      .lean();
    if (!task) throw new NotFoundException('Task or subtask not found');
    return task;
  }

  // ---------------- Helpers ----------------

  /** A task may only use a category that belongs to the same user. */
  private async assertCategoryOwned(userId: string, categoryId: string) {
    const exists = await this.categoryModel.exists({ _id: categoryId, userId });
    if (!exists) throw new BadRequestException('Category not found');
  }
}
