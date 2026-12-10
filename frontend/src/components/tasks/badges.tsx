import type { Priority, Status } from "@/lib/types";

const PRIORITY: Record<Priority, { label: string; cls: string }> = {
  low: { label: "Low", cls: "bg-gray-100 text-gray-700" },
  medium: { label: "Medium", cls: "bg-yellow-100 text-yellow-800" },
  high: { label: "High", cls: "bg-red-100 text-red-700" },
};

const STATUS: Record<Status, { label: string; cls: string }> = {
  pending: { label: "Pending", cls: "bg-slate-100 text-slate-700" },
  in_progress: { label: "In progress", cls: "bg-blue-100 text-blue-700" },
  completed: { label: "Completed", cls: "bg-green-100 text-green-700" },
};

const base = "inline-block rounded-full px-2.5 py-0.5 text-xs font-medium";

export function PriorityBadge({ priority }: { priority: Priority }) {
  const p = PRIORITY[priority];
  return <span className={`${base} ${p.cls}`}>{p.label} priority</span>;
}

export function StatusBadge({ status }: { status: Status }) {
  const s = STATUS[status];
  return <span className={`${base} ${s.cls}`}>{s.label}</span>;
}

export function OverdueBadge() {
  return <span className={`${base} bg-red-600 text-white`}>Overdue</span>;
}
