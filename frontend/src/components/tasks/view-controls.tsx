"use client";

import {
  currentYear,
  dayLabel,
  shiftDays,
  todayInZone,
  weekLabel,
} from "@/lib/datetime";
import type { View } from "@/lib/task-query";

type Props = {
  view: View;
  onViewChange: (view: View) => void;
  weekDate: string;
  onWeekDate: (date: string) => void;
  year: number;
  onYear: (year: number) => void;
  date: string;
  onDate: (date: string) => void;
};

const TABS: { id: View; label: string }[] = [
  { id: "all", label: "All" },
  { id: "week", label: "Week" },
  { id: "year", label: "Year" },
  { id: "date", label: "Date" },
];

const MIN_YEAR = 2000; // matches the backend validation
const MAX_YEAR = 2100;

const navBtn =
  "rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm hover:bg-gray-50";
const dateInput =
  "rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500";

export function ViewControls(props: Props) {
  const {
    view,
    onViewChange,
    weekDate,
    onWeekDate,
    year,
    onYear,
    date,
    onDate,
  } = props;

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="Task views"
        className="flex gap-1 rounded-lg bg-gray-100 p-1"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={view === t.id}
            onClick={() => onViewChange(t.id)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
              view === t.id
                ? "bg-white text-blue-700 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {view === "week" && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onWeekDate(shiftDays(weekDate, -7))}
            aria-label="Previous week"
            className={navBtn}
          >
            ‹
          </button>
          <span className="min-w-44 text-center text-sm font-medium">
            {weekLabel(weekDate)}
          </span>
          <button
            onClick={() => onWeekDate(shiftDays(weekDate, 7))}
            aria-label="Next week"
            className={navBtn}
          >
            ›
          </button>
          <button onClick={() => onWeekDate(todayInZone())} className={navBtn}>
            This week
          </button>
          <input
            type="date"
            value={weekDate}
            onChange={(e) => e.target.value && onWeekDate(e.target.value)}
            aria-label="Jump to the week containing this date"
            className={dateInput}
          />
        </div>
      )}

      {view === "year" && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onYear(Math.max(MIN_YEAR, year - 1))}
            aria-label="Previous year"
            className={navBtn}
          >
            ‹
          </button>
          <span className="min-w-16 text-center text-sm font-medium">
            {year}
          </span>
          <button
            onClick={() => onYear(Math.min(MAX_YEAR, year + 1))}
            aria-label="Next year"
            className={navBtn}
          >
            ›
          </button>
          <button onClick={() => onYear(currentYear())} className={navBtn}>
            This year
          </button>
        </div>
      )}

      {view === "date" && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && onDate(e.target.value)}
            aria-label="Choose a date"
            className={dateInput}
          />
          <button onClick={() => onDate(todayInZone())} className={navBtn}>
            Today
          </button>
          <span className="text-sm text-gray-600">{dayLabel(date)}</span>
        </div>
      )}
    </div>
  );
}
