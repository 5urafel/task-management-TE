import { z } from 'zod';
import { objectIdSchema } from '../../common/schemas/object-id.schema.js';
import { PRIORITIES, STATUSES } from '../schemas/task.schema.js';
import { DateTime } from 'luxon';

const title = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(120, 'Title is too long');
const description = z.string().trim().max(2000, 'Description is too long');
// The client sends an ISO timestamp (UTC); we convert it to a Date.
const deadline = z
  .string()
  .datetime({ offset: true, message: 'Deadline must be a valid date and time' })
  .transform((s) => new Date(s));

export const createTaskSchema = z.object({
  title,
  description: description.optional().default(''),
  priority: z.enum(PRIORITIES).default('medium'),
  status: z.enum(STATUSES).default('pending'),
  deadline,
  categoryId: objectIdSchema.nullable().optional(),
});

// No defaults here: a PATCH must only change the fields that were sent.
export const updateTaskSchema = z
  .object({
    title: title.optional(),
    description: description.optional(),
    priority: z.enum(PRIORITIES).optional(),
    status: z.enum(STATUSES).optional(),
    deadline: deadline.optional(),
    categoryId: objectIdSchema.nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Provide at least one field to update',
  });

export const createSubtaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Subtask title is required')
    .max(120, 'Subtask title is too long'),
});

export const updateSubtaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Subtask title is required')
      .max(120)
      .optional(),
    done: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Provide at least one field to update',
  });

// ---------- Query strings ----------

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine((s) => DateTime.fromISO(s).isValid, 'Not a real calendar date');

// Shared by the full list and all date views. The frontend omits empty values.
export const listQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  // a category id, or "none" for uncategorized tasks
  categoryId: z.union([objectIdSchema, z.literal('none')]).optional(),
  sortBy: z.enum(['deadline', 'priority']).default('deadline'),
  order: z.enum(['asc', 'desc']).default('asc'),
});

export const weekQuerySchema = listQuerySchema.extend({
  date: dateString.optional(),
});
export const yearQuerySchema = listQuerySchema.extend({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});
export const dateQuerySchema = listQuerySchema.extend({
  date: dateString.optional(),
});

export type ListQueryDto = z.infer<typeof listQuerySchema>;
export type WeekQueryDto = z.infer<typeof weekQuerySchema>;
export type YearQueryDto = z.infer<typeof yearQuerySchema>;
export type DateQueryDto = z.infer<typeof dateQuerySchema>;

export type CreateTaskDto = z.infer<typeof createTaskSchema>;
export type UpdateTaskDto = z.infer<typeof updateTaskSchema>;
export type CreateSubtaskDto = z.infer<typeof createSubtaskSchema>;
export type UpdateSubtaskDto = z.infer<typeof updateSubtaskSchema>;
