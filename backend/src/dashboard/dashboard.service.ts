import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Task } from '../tasks/schemas/task.schema.js';

type Row = {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
};

// 1 if the condition is true, else 0. Summing these counts matching documents.
const count = (condition: object) => ({ $sum: { $cond: [condition, 1, 0] } });

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Task.name) private readonly taskModel: Model<Task>,
  ) {}

  async getStats(userId: string) {
    const now = new Date();

    const [row] = await this.taskModel.aggregate<Row>([
      // aggregate() does NOT cast strings to ObjectIds, so we convert explicitly.
      { $match: { userId: new Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pending: count({ $eq: ['$status', 'pending'] }),
          inProgress: count({ $eq: ['$status', 'in_progress'] }),
          completed: count({ $eq: ['$status', 'completed'] }),
          // overdue = past the deadline AND not completed
          overdue: count({
            $and: [
              { $ne: ['$status', 'completed'] },
              { $lt: ['$deadline', now] },
            ],
          }),
        },
      },
    ]);

    // A user with no tasks produces no group row at all, so default everything to 0.
    const stats = row ?? {
      total: 0,
      pending: 0,
      inProgress: 0,
      completed: 0,
      overdue: 0,
    };
    const completionPercentage =
      stats.total === 0 ? 0 : Math.round((stats.completed / stats.total) * 100);

    return {
      total: stats.total,
      pending: stats.pending,
      inProgress: stats.inProgress,
      completed: stats.completed,
      overdue: stats.overdue,
      completionPercentage,
    };
  }
}
