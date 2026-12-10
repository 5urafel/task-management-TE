"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field, SubmitButton } from "@/components/auth/form-parts";
import { ApiError, api } from "@/lib/api";
import { resetSchema, type ResetForm } from "@/lib/schemas";
import { useCountdown } from "@/lib/use-countdown";

function ResetPasswordForm() {
  const router = useRouter();
  const email = useSearchParams().get("email") ?? "";
  const [cooldown, setCooldown] = useCountdown(60);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetForm>({ resolver: zodResolver(resetSchema) });

  if (!email) {
    return (
      <AuthShell title="Reset password" subtitle="No email provided">
        <Link
          href="/forgot-password"
          className="block text-center text-blue-600 hover:underline"
        >
          Start again
        </Link>
      </AuthShell>
    );
  }

  async function onSubmit(values: ResetForm) {
    try {
      await api("/auth/reset-password", {
        body: { email, code: values.code, newPassword: values.newPassword },
      });
      toast.success("Password updated. Please log in.");
      router.push("/login");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Reset failed");
    }
  }

  async function resend() {
    try {
      await api("/auth/resend-otp", { body: { email, purpose: "reset" } });
      toast.success("A new code has been sent");
      setCooldown(60);
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 429 &&
        err.body?.retryAfter
      ) {
        setCooldown(err.body.retryAfter);
      }
      toast.error(
        err instanceof Error ? err.message : "Could not resend the code",
      );
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle={`Enter the code sent to ${email} and choose a new password.`}
      footer={
        <Link href="/login" className="text-blue-600 hover:underline">
          Back to login
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field
          label="Reset code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="123456"
          error={errors.code?.message}
          {...register("code")}
        />
        <Field
          label="New password"
          type="password"
          autoComplete="new-password"
          error={errors.newPassword?.message}
          {...register("newPassword")}
        />
        <Field
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <SubmitButton loading={isSubmitting}>Reset password</SubmitButton>
      </form>

      <button
        type="button"
        onClick={resend}
        disabled={cooldown > 0}
        className="w-full text-center text-sm text-blue-600 hover:underline disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline"
      >
        {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
      </button>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
