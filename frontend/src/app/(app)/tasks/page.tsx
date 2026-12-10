"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CategoryManager } from "@/components/tasks/category-manager";
import { FilterBar } from "@/components/tasks/filter-bar";
import { TaskCard } from "@/components/tasks/task-card";
import { TaskFormModal } from "@/components/tasks/task-form-modal";
import { ViewControls } from "@/components/tasks/view-controls";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { api } from "@/lib/api";
import { currentYear, dayLabel, todayInZone, weekLabel } from "@/lib/datetime";
import {
  buildTaskPath,
  DEFAULT_FILTERS,
  hasActiveFilters,
  type TaskFilters,
  type View,
} from "@/lib/task-query";
import type { Category, Task } from "@/lib/types";
import { useDebounce } from "@/lib/use-debounce";

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true); // first load only
  const [refreshing, setRefreshing] = useState(false); // any later fetch
  const [error, setError] = useState<string | null>(null);

  // What to show
  const [view, setView] = useState<View>("all");
  const [weekDate, setWeekDate] = useState(todayInZone);
  const [year, setYear] = useState(currentYear);
  const [date, setDate] = useState(todayInZone);
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 400);

  // Dialogs
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const path = useMemo(
    () =>
      buildTaskPath(
        view,
        { weekDate, year, date },
        { ...filters, search: debouncedSearch },
      ),
    [view, weekDate, year, date, filters, debouncedSearch],
  );

  // If responses arrive out of order, only the newest request may update the screen.
  const requestId = useRef(0);

  const fetchTasks = useCallback(async () => {
    const id = ++requestId.current;
    setRefreshing(true);
    try {
      const data = await api<Task[]>(path);
      if (id !== requestId.current) return;
      setTasks(data);
      setError(null);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(
        err instanceof Error ? err.message : "Could not load your tasks",
      );
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [path]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    api<Category[]>("/categories")
      .then(setCategories)
      .catch(() => toast.error("Could not load categories"));
  }, []);

  const categoryNames = useMemo(
    () => new Map(categories.map((c) => [c._id, c.name])),
    [categories],
  );

  const periodLabel =
    view === "week"
      ? `Week of ${weekLabel(weekDate)}`
      : view === "year"
        ? `Year ${year}`
        : view === "date"
          ? dayLabel(date)
          : "All tasks";

  const filtered = hasActiveFilters(filters);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(task: Task) {
    setEditing(task);
    setFormOpen(true);
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api(`/tasks/${deleting._id}`, { method: "DELETE" });
      setTasks((prev) => prev.filter((t) => t._id !== deleting._id));
      toast.success("Task deleted");
      setDeleting(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not delete the task",
      );
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">My tasks</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setCategoriesOpen(true)}
            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-50"
          >
            Categories
          </button>
          <button
            onClick={openCreate}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            + New task
          </button>
        </div>
      </div>

      <ViewControls
        view={view}
        onViewChange={setView}
        weekDate={weekDate}
        onWeekDate={setWeekDate}
        year={year}
        onYear={setYear}
        date={date}
        onDate={setDate}
      />

      <FilterBar
        filters={filters}
        categories={categories}
        onChange={setFilters}
      />

      <div className="flex items-center justify-between text-sm text-gray-600">
        <span className="font-medium">{periodLabel}</span>
        <span className="flex items-center gap-2">
          {refreshing && !loading && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          )}
          {!loading &&
            !error &&
            `${tasks.length} task${tasks.length === 1 ? "" : "s"}`}
        </span>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <span className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : error ? (
        <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-red-700">{error}</p>
          <button
            onClick={fetchTasks}
            className="rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      ) : tasks.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          {filtered || view !== "all" ? (
            <>
              <p className="text-lg font-medium">No tasks match</p>
              <p className="text-sm text-gray-500">
                {filtered
                  ? "Try a different search or clear your filters."
                  : "Nothing is due in this period."}
              </p>
              {filtered && (
                <button
                  onClick={() =>
                    setFilters({ ...DEFAULT_FILTERS, sort: filters.sort })
                  }
                  className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
                >
                  Clear filters
                </button>
              )}
            </>
          ) : (
            <>
              <p className="text-lg font-medium">No tasks yet</p>
              <p className="text-sm text-gray-500">
                Create your first task to get started.
              </p>
              <button
                onClick={openCreate}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                + New task
              </button>
            </>
          )}
        </div>
      ) : (
        <div
          className={`space-y-3 transition-opacity ${refreshing ? "opacity-70" : ""}`}
        >
          {tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              categoryName={
                task.categoryId ? categoryNames.get(task.categoryId) : undefined
              }
              onEdit={openEdit}
              onDelete={setDeleting}
              onUpdated={() => fetchTasks()}
            />
          ))}
        </div>
      )}

      {formOpen && (
        <TaskFormModal
          key={editing?._id ?? "new"}
          task={editing}
          categories={categories}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            fetchTasks();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete task?"
          message={`"${deleting.title}" will be permanently deleted. This cannot be undone.`}
          loading={deleteBusy}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}

      {categoriesOpen && (
        <CategoryManager
          categories={categories}
          onChange={setCategories}
          onDeleted={(id) => {
            // If the deleted category was the active filter, resetting it triggers a refetch.
            if (filters.categoryId === id)
              setFilters((f) => ({ ...f, categoryId: "" }));
            else fetchTasks();
          }}
          onClose={() => setCategoriesOpen(false)}
        />
      )}
    </main>
  );
}
