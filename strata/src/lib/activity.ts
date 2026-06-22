// Real streak + momentum, computed from recorded sub-task completions.
// Dates are local "YYYY-MM-DD" so "today" matches the user's calendar day.
import type { ActivityEvent } from "../types/model";

export function todayISO(): string {
  return toISO(new Date());
}

function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return toISO(new Date(y, m - 1, d + delta));
}

// Consecutive days (ending today) with at least one completion in this category.
export function streakFor(activity: ActivityEvent[], categoryId: string, today: string = todayISO()): number {
  const days = new Set(activity.filter((e) => e.categoryId === categoryId).map((e) => e.date));
  let streak = 0;
  let cursor = today;
  while (days.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

// Completions per day over the last 7 days, oldest first (last entry = today).
export function momentumFor(activity: ActivityEvent[], categoryId: string, today: string = todayISO()): number[] {
  const counts: Record<string, number> = {};
  activity
    .filter((e) => e.categoryId === categoryId)
    .forEach((e) => { counts[e.date] = (counts[e.date] || 0) + 1; });
  const out: number[] = [];
  for (let i = 6; i >= 0; i--) out.push(counts[addDays(today, -i)] || 0);
  return out;
}
