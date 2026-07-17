import type { Entry } from "./types";

/**
 * Current streak: consecutive days with count > 0, walking backward from
 * today. A missed day (or today not yet completed) breaks the streak,
 * except today itself is allowed to be empty without breaking a streak
 * that ended yesterday.
 */
export function getCurrentStreak(entries: Pick<Entry, "date" | "count">[]): number {
  const completedDates = new Set(
    entries.filter((e) => e.count > 0).map((e) => e.date),
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  const cursor = new Date(today);

  // If today has no completion yet, start counting from yesterday so an
  // in-progress day doesn't zero out an active streak.
  if (!completedDates.has(cursor.toISOString().slice(0, 10))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (completedDates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}
