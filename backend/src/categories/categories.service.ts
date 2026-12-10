import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Task } from '../tasks/schemas/task.schema.js';
import { Category } from './schemas/category.schema.js';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name) private readonly categoryModel: Model<Category>,
    @InjectModel(Task.name) private readonly taskModel: Model<Task>,
  ) {}

  list(userId: string) {
    return this.categoryModel
      .find({ userId })
      .collation({ locale: 'en', strength: 2 })
      .sort({ name: 1 })
      .lean();
  }

  async create(userId: string, name: string) {
    try {
      const category = await this.categoryModel.create({
        userId: new Types.ObjectId(userId),
        name,
      });
      return category.toObject();
    } catch (err) {
      this.handleDuplicate(err);
    }
  }

  async rename(userId: string, id: string, name: string) {
    let category;
    try {
      category = await this.categoryModel
        .findOneAndUpdate(
          { _id: id, userId },
          { name },
          { returnDocument: 'after', runValidators: true },
        )
        .lean();
    } catch (err) {
      this.handleDuplicate(err);
    }
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async remove(userId: string, id: string) {
    const result = await this.categoryModel.deleteOne({ _id: id, userId });
    if (result.deletedCount === 0)
      throw new NotFoundException('Category not found');

    // Required behavior: tasks are kept, just unassigned.
    await this.taskModel.updateMany(
      { userId, categoryId: id },
      { $set: { categoryId: null } },
    );
    return { message: 'Category deleted. Its tasks are now uncategorized.' };
  }

  /** Turns the unique-index error (code 11000) into a friendly 409. Other errors pass through. */
  private handleDuplicate(err: unknown): never {
    if ((err as { code?: number }).code === 11000) {
      throw new ConflictException('You already have a category with this name');
    }
    throw err;
  }
}
