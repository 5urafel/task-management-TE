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
import { useAuth } from "@/lib/auth-context";
import { otpSchema, type OtpForm } from "@/lib/schemas";
import { useCountdown } from "@/lib/use-countdown";

function VerifyOtpForm() {
  const router = useRouter();
  const email = useSearchParams().get("email") ?? "";
  const { refresh } = useAuth();
  const [cooldown, setCooldown] = useCountdown(60); // a code was just sent

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OtpForm>({ resolver: zodResolver(otpSchema) });

  if (!email) {
    return (
      <AuthShell title="Verification" subtitle="No email provided">
        <Link
          href="/login"
          className="block text-center text-blue-600 hover:underline"
        >
          Back to login
        </Link>
      </AuthShell>
    );
  }

  async function onSubmit(values: OtpForm) {
    try {
      await api("/auth/verify-otp", { body: { email, code: values.code } });
      await refresh(); // loads the user from the new cookie
      toast.success("Logged in");
      router.replace("/dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification failed");
      reset();
    }
  }

  async function resend() {
    try {
      await api("/auth/resend-otp", { body: { email, purpose: "login" } });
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
      title="Enter your code"
      subtitle={`We sent a 6-digit code to ${email}. It expires in 5 minutes.`}
      footer={
        <Link href="/login" className="text-blue-600 hover:underline">
          Back to login
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field
          label="Verification code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="123456"
          error={errors.code?.message}
          {...register("code")}
        />
        <SubmitButton loading={isSubmitting}>Verify and log in</SubmitButton>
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

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={null}>
      <VerifyOtpForm />
    </Suspense>
  );
}
