"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

export function LandingActions() {
  const { user, loading } = useAuth();

  if (loading) return <div className="h-10" />;

  if (user) {
    return (
      <Link
        href="/dashboard"
        className="rounded-md bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700"
      >
        Go to dashboard
      </Link>
    );
  }

  return (
    <div className="flex gap-3">
      <Link
        href="/login"
        className="rounded-md bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700"
      >
        Log in
      </Link>
      <Link
        href="/register"
        className="rounded-md border border-gray-300 px-5 py-2 font-medium hover:bg-gray-50"
      >
        Register
      </Link>
    </div>
  );
}
