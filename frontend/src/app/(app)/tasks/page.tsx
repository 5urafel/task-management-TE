"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CategoryManager } from "@/components/tasks/category-manager";
import { TaskCard } from "@/components/tasks/task-card";
import { TaskFormModal } from "@/components/tasks/task-form-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { api } from "@/lib/api";
import type { Category, Task } from "@/lib/types";

const byDeadline = (a: Task, b: Task) =>
  new Date(a.deadline).getTime() - new Date(b.deadline).getTime();

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const [t, c] = await Promise.all([
        api<Task[]>("/tasks"),
        api<Category[]>("/categories"),
      ]);
      setTasks(t);
      setCategories(c);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load your tasks",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categoryNames = useMemo(
    () => new Map(categories.map((c) => [c._id, c.name])),
    [categories],
  );

  /** Inserts a new task or replaces an updated one, keeping deadline order. */
  function upsertTask(saved: Task) {
    setTasks((prev) => {
      const exists = prev.some((t) => t._id === saved._id);
      const next = exists
        ? prev.map((t) => (t._id === saved._id ? saved : t))
        : [...prev, saved];
      return next.sort(byDeadline);
    });
  }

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
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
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

      {loading ? (
        <div className="flex justify-center py-16">
          <span className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : error ? (
        <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-red-700">{error}</p>
          <button
            onClick={() => {
              setLoading(true);
              load();
            }}
            className="rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      ) : tasks.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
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
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              categoryName={
                task.categoryId ? categoryNames.get(task.categoryId) : undefined
              }
              onEdit={openEdit}
              onDelete={setDeleting}
              onUpdated={upsertTask}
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
          onSaved={(saved) => {
            upsertTask(saved);
            setFormOpen(false);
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
          onDeleted={(id) =>
            setTasks((prev) =>
              prev.map((t) =>
                t.categoryId === id ? { ...t, categoryId: null } : t,
              ),
            )
          }
          onClose={() => setCategoriesOpen(false)}
        />
      )}
    </main>
  );
}
