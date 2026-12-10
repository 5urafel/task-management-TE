import { DateTime } from 'luxon';

/** start is inclusive, end is exclusive. Both are UTC instants. */
export type DateRange = { start: Date; end: Date };

function toRange(start: DateTime, end: DateTime): DateRange {
  return { start: start.toUTC().toJSDate(), end: end.toUTC().toJSDate() };
}

function base(zone: string, date?: string): DateTime {
  // "2026-12-10" is interpreted as midnight in `zone`, not in UTC.
  return date ? DateTime.fromISO(date, { zone }) : DateTime.now().setZone(zone);
}

/** The Monday-to-Sunday week that contains `date` (YYYY-MM-DD). Defaults to the current week. */
export function weekRange(zone: string, date?: string): DateRange {
  const start = base(zone, date).startOf('week'); // Luxon weeks start on Monday
  return toRange(start, start.plus({ weeks: 1 }));
}

/** Jan 1 to Dec 31 of `year`. Defaults to the current year. */
export function yearRange(zone: string, year?: number): DateRange {
  const start = (
    year
      ? DateTime.fromObject({ year }, { zone })
      : DateTime.now().setZone(zone)
  ).startOf('year');
  return toRange(start, start.plus({ years: 1 }));
}

/** 00:00 to 23:59:59.999 of `date` (YYYY-MM-DD). Defaults to today. */
export function dayRange(zone: string, date?: string): DateRange {
  const start = base(zone, date).startOf('day');
  return toRange(start, start.plus({ days: 1 }));
}
