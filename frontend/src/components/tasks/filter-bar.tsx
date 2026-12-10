"use client";

import {
  DEFAULT_FILTERS,
  hasActiveFilters,
  type TaskFilters,
} from "@/lib/task-query";
import type { Category } from "@/lib/types";

type Props = {
  filters: TaskFilters;
  categories: Category[];
  onChange: (filters: TaskFilters) => void;
};

const control =
  "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500";

export function FilterBar({ filters, categories, onChange }: Props) {
  const set = (patch: Partial<TaskFilters>) =>
    onChange({ ...filters, ...patch });

  return (
    <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-3">
      <input
        type="search"
        value={filters.search}
        onChange={(e) => set({ search: e.target.value })}
        placeholder="Search tasks by title"
        aria-label="Search tasks by title"
        maxLength={100}
        className={control}
      />

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <select
          value={filters.status}
          onChange={(e) => set({ status: e.target.value })}
          aria-label="Filter by status"
          className={control}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In progress</option>
          <option value="completed">Completed</option>
        </select>

        <select
          value={filters.priority}
          onChange={(e) => set({ priority: e.target.value })}
          aria-label="Filter by priority"
          className={control}
        >
          <option value="">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          value={filters.categoryId}
          onChange={(e) => set({ categoryId: e.target.value })}
          aria-label="Filter by category"
          className={control}
        >
          <option value="">All categories</option>
          <option value="none">Uncategorized</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={filters.sort}
          onChange={(e) => set({ sort: e.target.value })}
          aria-label="Sort tasks"
          className={`${control} col-span-2 lg:col-span-1`}
        >
          <option value="deadline:asc">Deadline: soonest first</option>
          <option value="deadline:desc">Deadline: latest first</option>
          <option value="priority:desc">Priority: high first</option>
          <option value="priority:asc">Priority: low first</option>
        </select>
      </div>

      {hasActiveFilters(filters) && (
        <button
          onClick={() => onChange({ ...DEFAULT_FILTERS, sort: filters.sort })}
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
