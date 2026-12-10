export type Priority = "low" | "medium" | "high";
export type Status = "pending" | "in_progress" | "completed";

export type Subtask = { _id: string; title: string; done: boolean };
export type Category = { _id: string; name: string };

export type Task = {
  _id: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  deadline: string; // ISO string (UTC)
  categoryId: string | null;
  subtasks: Subtask[];
  createdAt: string;
  updatedAt: string;
  reminderSentAt: string | null;
};

export type DashboardStats = {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  completionPercentage: number;
};
