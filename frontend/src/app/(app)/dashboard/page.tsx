"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <main className="mx-auto max-w-4xl space-y-4 px-4 py-8">
      <h1 className="text-2xl font-bold">Hello, {user?.name}</h1>
      <p className="text-gray-600">
        Dashboard statistics are coming in Phase 4.
      </p>
      <Link
        href="/tasks"
        className="inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        Go to my tasks
      </Link>
    </main>
  );
}
