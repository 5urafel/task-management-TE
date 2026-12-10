import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export const PRIORITIES = ['low', 'medium', 'high'] as const;
export const STATUSES = ['pending', 'in_progress', 'completed'] as const;
export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];

@Schema()
export class Subtask {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ default: false })
  done: boolean;
}
export const SubtaskSchema = SchemaFactory.createForClass(Subtask);

@Schema({ timestamps: true })
export class Task {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ default: '', trim: true })
  description: string;

  @Prop({ type: String, enum: PRIORITIES, default: 'medium' })
  priority: Priority;

  // 1 = low, 2 = medium, 3 = high. Lets us sort by priority numerically (Phase 4).
  @Prop({ required: true })
  priorityRank: number;

  @Prop({ type: String, enum: STATUSES, default: 'pending' })
  status: Status;

  @Prop({ type: Date, required: true })
  deadline: Date;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Category',
    default: null,
  })
  categoryId: Types.ObjectId | null;

  @Prop({ type: [SubtaskSchema], default: [] })
  subtasks: Subtask[];

  // Set when the reminder email is sent (Phase 5). Reset to null when the deadline changes.
  @Prop({ type: Date, default: null })
  reminderSentAt: Date | null;
}

export type TaskDocument = HydratedDocument<Task>;
export const TaskSchema = SchemaFactory.createForClass(Task);

TaskSchema.index({ userId: 1, deadline: 1 });
// Used by the reminder job in Phase 5.
TaskSchema.index({ status: 1, deadline: 1, reminderSentAt: 1 });
