"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field, SubmitButton } from "@/components/auth/form-parts";
import { api } from "@/lib/api";
import { forgotSchema, type ForgotForm } from "@/lib/schemas";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotForm>({ resolver: zodResolver(forgotSchema) });

  async function onSubmit(values: ForgotForm) {
    try {
      await api("/auth/forgot-password", { body: values });
      toast.success("If that email is registered, a reset code is on its way");
      router.push(`/reset-password?email=${encodeURIComponent(values.email)}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed");
    }
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a reset code"
      footer={
        <Link href="/login" className="text-blue-600 hover:underline">
          Back to login
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register("email")}
        />
        <SubmitButton loading={isSubmitting}>Send reset code</SubmitButton>
      </form>
    </AuthShell>
  );
}
