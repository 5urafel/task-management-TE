export type View = "all" | "week" | "year" | "date";

export type TaskFilters = {
  search: string;
  status: string;
  priority: string;
  categoryId: string;
  sort: string;
};

export const DEFAULT_FILTERS: TaskFilters = {
  search: "",
  status: "",
  priority: "",
  categoryId: "",
  sort: "deadline:asc",
};

export type Period = { weekDate: string; year: number; date: string };

export function hasActiveFilters(f: TaskFilters): boolean {
  return Boolean(f.search.trim() || f.status || f.priority || f.categoryId);
}

/** Builds the API path (without the /api prefix). Empty filters are omitted. */
export function buildTaskPath(
  view: View,
  period: Period,
  f: TaskFilters,
): string {
  const params = new URLSearchParams();
  if (f.search.trim()) params.set("search", f.search.trim());
  if (f.status) params.set("status", f.status);
  if (f.priority) params.set("priority", f.priority);
  if (f.categoryId) params.set("categoryId", f.categoryId);

  const [sortBy, order] = f.sort.split(":");
  params.set("sortBy", sortBy);
  params.set("order", order);

  let base = "/tasks";
  if (view === "week") {
    base = "/tasks/week";
    params.set("date", period.weekDate);
  } else if (view === "year") {
    base = "/tasks/year";
    params.set("year", String(period.year));
  } else if (view === "date") {
    base = "/tasks/date";
    params.set("date", period.date);
  }
  return `${base}?${params.toString()}`;
}
