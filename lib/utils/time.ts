// All temporal reasoning happens in Eastern time (handles EST/EDT automatically).

export const TIMEZONE = "America/New_York";

// Shift bounds, minutes from midnight.
export const MORNING_START = 6 * 60; // 06:00
export const MORNING_END = 14 * 60; // 14:00
export const NAP_START = 14 * 60; // 14:00
export const NAP_END = 16 * 60; // 16:00
export const EVENING_START = 16 * 60; // 16:00
export const EVENING_END = 24 * 60; // 24:00 (midnight)
export const SLEEP_START = 0; // 00:00
export const SLEEP_END = 6 * 60; // 06:00

export const SHIFT_LENGTH_MIN = 8 * 60; // each active shift is 8 hours

export type Period = "morning" | "evening";
export type ShiftStatus = "active" | "nap" | "sleep";

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export interface EasternParts {
  dayOfWeek: number; // 0 = Sunday
  hour: number;
  minute: number;
  minuteOfDay: number;
  year: number;
  month: number; // 1-12
  day: number;
}

/** Decompose an instant into Eastern wall-clock parts. */
export function easternParts(date: Date): EasternParts {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(
    dtf.formatToParts(date).map((p) => [p.type, p.value])
  );
  let hour = parseInt(parts.hour, 10);
  if (hour === 24) hour = 0; // some runtimes emit "24" at midnight
  const minute = parseInt(parts.minute, 10);
  return {
    dayOfWeek: WEEKDAY_INDEX[parts.weekday] ?? 0,
    hour,
    minute,
    minuteOfDay: hour * 60 + minute,
    year: parseInt(parts.year, 10),
    month: parseInt(parts.month, 10),
    day: parseInt(parts.day, 10),
  };
}

export interface ResolvedBlock {
  dayOfWeek: number;
  period: Period;
  status: ShiftStatus;
  /** The stable slug for this block, e.g. "monday-evening". */
  key: string;
}

/**
 * Resolve which Lionel "owns" a given instant.
 * - Active morning/evening shifts map directly.
 * - The 14:00-16:00 nap is attributed to that day's Morning Lionel (just clocked out).
 * - The 00:00-06:00 sleep is attributed to the *previous* day's Evening Lionel.
 */
export function resolveBlock(date: Date): ResolvedBlock {
  const { dayOfWeek, minuteOfDay } = easternParts(date);

  if (minuteOfDay >= MORNING_START && minuteOfDay < MORNING_END) {
    return blockOf(dayOfWeek, "morning", "active");
  }
  if (minuteOfDay >= NAP_START && minuteOfDay < NAP_END) {
    return blockOf(dayOfWeek, "morning", "nap");
  }
  if (minuteOfDay >= EVENING_START && minuteOfDay < EVENING_END) {
    return blockOf(dayOfWeek, "evening", "active");
  }
  // Remaining window is 00:00-06:00 — belongs to yesterday's Evening Lionel.
  const prevDay = (dayOfWeek + 6) % 7;
  return blockOf(prevDay, "evening", "sleep");
}

function blockOf(
  dayOfWeek: number,
  period: Period,
  status: ShiftStatus
): ResolvedBlock {
  return { dayOfWeek, period, status, key: blockKey(dayOfWeek, period) };
}

export function blockKey(dayOfWeek: number, period: Period): string {
  return `${DAY_NAMES[dayOfWeek].toLowerCase()}-${period.toLowerCase()}`;
}

export function blockLabel(dayOfWeek: number, period: Period): string {
  const p = period === "morning" ? "Morning" : "Evening";
  return `${DAY_NAMES[dayOfWeek]} ${p}`;
}

export function shiftBounds(period: Period): { start: number; end: number } {
  return period === "morning"
    ? { start: MORNING_START, end: MORNING_END }
    : { start: EVENING_START, end: EVENING_END };
}

/** Format minutes-from-midnight as a friendly clock label, e.g. 1050 -> "5:30pm". */
export function formatMinute(min: number): string {
  const m = ((min % 1440) + 1440) % 1440;
  let hour = Math.floor(m / 60);
  const minute = m % 60;
  const ampm = hour >= 12 ? "pm" : "am";
  hour = hour % 12;
  if (hour === 0) hour = 12;
  const mm = minute.toString().padStart(2, "0");
  return minute === 0 ? `${hour}${ampm}` : `${hour}:${mm}${ampm}`;
}

/** Format an instant as an Eastern clock label, e.g. "5:30pm". */
export function formatEasternTime(date: Date): string {
  const { minuteOfDay } = easternParts(date);
  return formatMinute(minuteOfDay);
}

/** Format an instant as an Eastern date, e.g. "Mon, Jun 2". */
export function formatEasternDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function humanDuration(minutes?: number | null): string | null {
  if (minutes == null) return null;
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}
