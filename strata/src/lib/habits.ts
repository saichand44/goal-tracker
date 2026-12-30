// Pure habit functions. A habit's ticks live in HabitCompletions (date -> ids
// of the habits done that day); scores are computed from it, never stored.
import type { Habit, HabitCompletions } from "../types/model";

export const isHabitCompletedOn = (completions: HabitCompletions, habitId: string, isoDate: string): boolean =>
  (completions[isoDate] ?? []).includes(habitId);

// Share (0..1) of the current habits completed on a date.
export function dailyHabitScore(habits: Habit[], completions: HabitCompletions, isoDate: string): number {
  if (habits.length === 0) return 0;
  const completedCount = habits.filter((habit) => isHabitCompletedOn(completions, habit.id, isoDate)).length;
  return completedCount / habits.length;
}

export function withHabitCompletionToggled(completions: HabitCompletions, habitId: string, isoDate: string): HabitCompletions {
  const completedIds = completions[isoDate] ?? [];
  const nextCompletedIds = completedIds.includes(habitId)
    ? completedIds.filter((id) => id !== habitId)
    : [...completedIds, habitId];
  return withDay(completions, isoDate, nextCompletedIds);
}

export function withAllHabitsCompletedOn(completions: HabitCompletions, habits: Habit[], isoDate: string): HabitCompletions {
  return withDay(completions, isoDate, habits.map((habit) => habit.id));
}

// Drops a habit's ticks from every day (used when the habit is deleted).
export function withoutHabit(completions: HabitCompletions, habitId: string): HabitCompletions {
  return Object.keys(completions).reduce<HabitCompletions>(
    (remaining, isoDate) => withDay(remaining, isoDate, completions[isoDate].filter((id) => id !== habitId)),
    {}
  );
}

// Sets one day's completed ids; an empty day keeps no key.
function withDay(completions: HabitCompletions, isoDate: string, completedIds: string[]): HabitCompletions {
  const { [isoDate]: _replaced, ...otherDays } = completions;
  return completedIds.length > 0 ? { ...otherDays, [isoDate]: completedIds } : otherDays;
}
