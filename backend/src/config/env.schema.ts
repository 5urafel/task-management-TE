import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().default(4000),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'Use a long random secret'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  FRONTEND_URL: z.string().url(),

  MAIL_HOST: z.string().min(1),
  MAIL_PORT: z.coerce.number().default(2525),
  MAIL_USER: z.string().min(1),
  MAIL_PASS: z.string().min(1),
  MAIL_FROM: z.string().min(1),

  APP_TIMEZONE: z.string().default('Africa/Addis_Ababa'),
  REMINDER_CRON: z.string().default('*/15 * * * *'),
  REMINDER_ENABLED: z.enum(['true', 'false']).default('true'),
});

export type Env = z.infer<typeof envSchema>;
