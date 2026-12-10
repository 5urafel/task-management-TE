"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { formatDeadline, isOverdue } from "@/lib/datetime";
import type { Subtask, Task } from "@/lib/types";
import { OverdueBadge, PriorityBadge, StatusBadge } from "./badges";

type Props = {
  task: Task;
  categoryName?: string;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onUpdated: (task: Task) => void;
};

export function TaskCard({
  task,
  categoryName,
  onEdit,
  onDelete,
  onUpdated,
}: Props) {
  const [open, setOpen] = useState(false);
  const [newSub, setNewSub] = useState("");
  const [busy, setBusy] = useState(false);

  const doneCount = task.subtasks.filter((s) => s.done).length;
  const overdue = isOverdue(task.deadline, task.status);
  const completed = task.status === "completed";

  /** Runs an API call that returns the updated task and pushes it to the page. */
  async function run(call: () => Promise<Task>): Promise<boolean> {
    setBusy(true);
    try {
      onUpdated(await call());
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const toggleComplete = () =>
    run(() =>
      api<Task>(`/tasks/${task._id}`, {
        method: "PATCH",
        body: { status: completed ? "pending" : "completed" },
      }),
    );

  const toggleSubtask = (s: Subtask) =>
    run(() =>
      api<Task>(`/tasks/${task._id}/subtasks/${s._id}`, {
        method: "PATCH",
        body: { done: !s.done },
      }),
    );

  const removeSubtask = (s: Subtask) =>
    run(() =>
      api<Task>(`/tasks/${task._id}/subtasks/${s._id}`, { method: "DELETE" }),
    );

  async function addSubtask(e: FormEvent) {
    e.preventDefault();
    const title = newSub.trim();
    if (!title) return;
    const ok = await run(() =>
      api<Task>(`/tasks/${task._id}/subtasks`, { body: { title } }),
    );
    if (ok) setNewSub("");
  }

  return (
    <article
      className={`rounded-xl border bg-white p-4 shadow-sm ${
        overdue ? "border-red-300" : "border-gray-200"
      } ${busy ? "opacity-70" : ""}`}
    >
      <div className="flex items-start gap-3">
        <button
          onClick={toggleComplete}
          disabled={busy}
          aria-label={completed ? "Mark as not completed" : "Mark as completed"}
          title={completed ? "Mark as not completed" : "Mark as completed"}
          className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-xs ${
            completed
              ? "border-green-600 bg-green-600 text-white"
              : "border-gray-400 hover:border-green-600"
          }`}
        >
          {completed && "✓"}
        </button>

        <div className="min-w-0 flex-1 space-y-2">
          <h3
            className={`font-semibold break-words ${completed ? "text-gray-400 line-through" : ""}`}
          >
            {task.title}
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={task.priority} />
            <StatusBadge status={task.status} />
            {overdue && <OverdueBadge />}
            {categoryName && (
              <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700">
                {categoryName}
              </span>
            )}
          </div>

          <p
            className={`text-sm ${overdue ? "font-medium text-red-600" : "text-gray-500"}`}
          >
            Due {formatDeadline(task.deadline)}
          </p>
          {task.reminderSentAt && !completed && (
            <p className="text-xs text-gray-400">
              Reminder email sent {formatDeadline(task.reminderSentAt)}
            </p>
          )}

          {task.description && (
            <p className="text-sm break-words whitespace-pre-line text-gray-600">
              {task.description}
            </p>
          )}

          <button
            onClick={() => setOpen((o) => !o)}
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            {open ? "Hide" : "Show"} subtasks ({doneCount}/
            {task.subtasks.length} done)
          </button>

          {open && (
            <div className="space-y-2 rounded-md bg-gray-50 p-3">
              {task.subtasks.length === 0 && (
                <p className="text-sm text-gray-500">No subtasks yet.</p>
              )}
              <ul className="space-y-1">
                {task.subtasks.map((s) => (
                  <li key={s._id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={s.done}
                      disabled={busy}
                      onChange={() => toggleSubtask(s)}
                      className="h-4 w-4"
                    />
                    <span
                      className={`flex-1 break-words ${s.done ? "text-gray-400 line-through" : ""}`}
                    >
                      {s.title}
                    </span>
                    <button
                      onClick={() => removeSubtask(s)}
                      disabled={busy}
                      aria-label={`Remove subtask ${s.title}`}
                      className="text-gray-400 hover:text-red-600"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
              <form onSubmit={addSubtask} className="flex gap-2">
                <input
                  value={newSub}
                  onChange={(e) => setNewSub(e.target.value)}
                  placeholder="Add a subtask"
                  maxLength={120}
                  className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  disabled={busy || !newSub.trim()}
                  className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Add
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="mt-3 flex justify-end gap-2 border-t border-gray-100 pt-3">
          <button
            onClick={() => onEdit(task)}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
          >
            Edit
          </button>
          <button
            onClick={() => onDelete(task)}
            className="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}
