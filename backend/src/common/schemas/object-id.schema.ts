import { z } from 'zod';

/** Validates a 24-character hex MongoDB id (used for route params and body fields). */
export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
