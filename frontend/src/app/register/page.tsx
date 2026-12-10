"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field, SubmitButton } from "@/components/auth/form-parts";
import { ApiError, api } from "@/lib/api";
import { registerSchema, type RegisterForm } from "@/lib/schemas";

export default function RegisterPage() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(values: RegisterForm) {
    try {
      await api("/auth/register", {
        body: {
          name: values.name,
          email: values.email,
          password: values.password,
        },
      });
      toast.success("Account created. Please log in.");
      router.push("/login");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError("email", { message: err.message });
      } else {
        toast.error(err instanceof Error ? err.message : "Registration failed");
      }
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start organizing your tasks"
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-blue-600 hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field
          label="Name"
          autoComplete="name"
          error={errors.name?.message}
          {...register("name")}
        />
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register("email")}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <Field
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <SubmitButton loading={isSubmitting}>Create account</SubmitButton>
      </form>
    </AuthShell>
  );
}
