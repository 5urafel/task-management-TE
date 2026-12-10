import { DateTime } from "luxon";

// One documented time zone for the whole app .
export const APP_ZONE = "Africa/Addis_Ababa";
const INPUT_FORMAT = "yyyy-LL-dd'T'HH:mm";

/** "2026-12-20T10:00" typed in the form (Addis time) -> UTC ISO string for the API. */
export function toUtcIso(localInput: string): string {
  return (
    DateTime.fromFormat(localInput, INPUT_FORMAT, { zone: APP_ZONE })
      .toUTC()
      .toISO() ?? ""
  );
}

/** UTC ISO string from the API -> value for the datetime-local input (Addis time). */
export function toLocalInput(iso: string): string {
  return DateTime.fromISO(iso).setZone(APP_ZONE).toFormat(INPUT_FORMAT);
}

/** Tomorrow, on the hour, in Addis time. */
export function defaultDeadlineInput(): string {
  return DateTime.now()
    .setZone(APP_ZONE)
    .plus({ days: 1 })
    .set({ minute: 0, second: 0, millisecond: 0 })
    .toFormat(INPUT_FORMAT);
}

export function formatDeadline(iso: string): string {
  return DateTime.fromISO(iso)
    .setZone(APP_ZONE)
    .toFormat("ccc, dd LLL yyyy, HH:mm");
}

/** Overdue = past the deadline and not completed. */
export function isOverdue(deadlineIso: string, status: string): boolean {
  return status !== "completed" && new Date(deadlineIso).getTime() < Date.now();
}
