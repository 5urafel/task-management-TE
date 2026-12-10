"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { StatCard } from "@/components/dashboard/stat-card";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { DashboardStats } from "@/lib/types";

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStats(await api<DashboardStats>("/dashboard"));
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load statistics",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Hello, {user?.name}</h1>
        <Link
          href="/tasks"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Go to my tasks
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <span className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : error || !stats ? (
        <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-red-700">{error ?? "Something went wrong"}</p>
          <button
            onClick={load}
            className="rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      ) : stats.total === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-lg font-medium">No tasks yet</p>
          <p className="text-sm text-gray-500">
            Create a task and your statistics will appear here.
          </p>
          <Link
            href="/tasks"
            className="inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Create your first task
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <StatCard label="Total" value={stats.total} />
            <StatCard label="Pending" value={stats.pending} />
            <StatCard
              label="In progress"
              value={stats.inProgress}
              tone="blue"
            />
            <StatCard label="Completed" value={stats.completed} tone="green" />
            <StatCard
              label="Overdue"
              value={stats.overdue}
              tone={stats.overdue > 0 ? "red" : "default"}
            />
          </div>

          <section className="space-y-2 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Completion</span>
              <span>{stats.completionPercentage}%</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={stats.completionPercentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Completion percentage"
              className="h-3 w-full overflow-hidden rounded-full bg-gray-200"
            >
              <div
                className="h-full rounded-full bg-green-500 transition-all"
                style={{ width: `${stats.completionPercentage}%` }}
              />
            </div>
            <p className="text-xs text-gray-500">
              {stats.completed} of {stats.total} tasks completed. Overdue means
              past the deadline and not completed.
            </p>
          </section>
        </>
      )}
    </main>
  );
}
