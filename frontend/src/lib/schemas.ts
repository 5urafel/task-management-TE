import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Enter a valid email");

const password = z
  .string()
  .min(8, "At least 8 characters")
  .max(72, "At most 72 characters")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/\d/, "Include at least one number");

const code = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code");

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name is too short")
      .max(60, "Name is too long"),
    email,
    password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

export const otpSchema = z.object({ code });

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({
    code,
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterForm = z.infer<typeof registerSchema>;
export type LoginForm = z.infer<typeof loginSchema>;
export type OtpForm = z.infer<typeof otpSchema>;
export type ForgotForm = z.infer<typeof forgotSchema>;
export type ResetForm = z.infer<typeof resetSchema>;
