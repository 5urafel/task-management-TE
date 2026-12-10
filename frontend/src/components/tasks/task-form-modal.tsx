"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Field, SubmitButton } from "@/components/auth/form-parts";
import { Modal } from "@/components/ui/modal";
import { api } from "@/lib/api";
import { defaultDeadlineInput, toLocalInput, toUtcIso } from "@/lib/datetime";
import { taskFormSchema, type TaskFormValues } from "@/lib/schemas";
import type { Category, Task } from "@/lib/types";

type Props = {
  task: Task | null; // null = create mode
  categories: Category[];
  onClose: () => void;
  onSaved: (task: Task) => void;
};

const selectCls =
  "w-full rounded-md border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500";
const labelCls = "block text-sm font-medium text-gray-700";

export function TaskFormModal({ task, categories, onClose, onSaved }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      priority: task?.priority ?? "medium",
      status: task?.status ?? "pending",
      deadline: task ? toLocalInput(task.deadline) : defaultDeadlineInput(),
      categoryId: task?.categoryId ?? "",
    },
  });

  async function onSubmit(v: TaskFormValues) {
    const body = {
      title: v.title,
      description: v.description,
      priority: v.priority,
      status: v.status,
      deadline: toUtcIso(v.deadline),
      categoryId: v.categoryId || null,
    };
    try {
      const saved = task
        ? await api<Task>(`/tasks/${task._id}`, { method: "PATCH", body })
        : await api<Task>("/tasks", { body });
      toast.success(task ? "Task updated" : "Task created");
      onSaved(saved);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save the task",
      );
    }
  }

  return (
    <Modal title={task ? "Edit task" : "New task"} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field
          label="Title"
          error={errors.title?.message}
          {...register("title")}
        />

        <div className="space-y-1">
          <label htmlFor="description" className={labelCls}>
            Description <span className="text-gray-400">(optional)</span>
          </label>
          <textarea
            id="description"
            rows={3}
            className={selectCls}
            {...register("description")}
          />
          {errors.description && (
            <p className="text-sm text-red-600">{errors.description.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="priority" className={labelCls}>
              Priority
            </label>
            <select
              id="priority"
              className={selectCls}
              {...register("priority")}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="status" className={labelCls}>
              Status
            </label>
            <select id="status" className={selectCls} {...register("status")}>
              <option value="pending">Pending</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        <Field
          label="Deadline (Addis Ababa time)"
          type="datetime-local"
          error={errors.deadline?.message}
          {...register("deadline")}
        />

        <div className="space-y-1">
          <label htmlFor="categoryId" className={labelCls}>
            Category
          </label>
          <select
            id="categoryId"
            className={selectCls}
            {...register("categoryId")}
          >
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <SubmitButton loading={isSubmitting}>
          {task ? "Save changes" : "Create task"}
        </SubmitButton>
      </form>
    </Modal>
  );
}
