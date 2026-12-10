import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Enter a valid email');

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must include a letter')
  .regex(/\d/, 'Password must include a number');

const code = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Code must be 6 digits');

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name is too short')
    .max(60, 'Name is too long'),
  email,
  password,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

export const verifyOtpSchema = z.object({ email, code });

export const resendOtpSchema = z.object({
  email,
  purpose: z.enum(['login', 'reset']),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  email,
  code,
  newPassword: password,
});

export type RegisterDto = z.infer<typeof registerSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
export type VerifyOtpDto = z.infer<typeof verifyOtpSchema>;
export type ResendOtpDto = z.infer<typeof resendOtpSchema>;
export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
