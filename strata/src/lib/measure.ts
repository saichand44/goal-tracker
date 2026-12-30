// Pure functions for measured goals: a goal tracked by a number moving from a
// start value to a target value, with one logged value per day.
import type { GoalMeasure } from "../types/model";

// The most recently dated logged value, or the start value before any log.
export function latestMeasureValue(measure: GoalMeasure): number {
  const lastEntry = measure.entries[measure.entries.length - 1];
  return lastEntry ? lastEntry.value : measure.startValue;
}

// Share (0..1) of the way from the start value to the target value.
export function measureProgress(measure: GoalMeasure): number {
  const fullDistance = measure.targetValue - measure.startValue;
  if (fullDistance === 0) return 0;
  const coveredDistance = latestMeasureValue(measure) - measure.startValue;
  return Math.min(1, Math.max(0, coveredDistance / fullDistance));
}

// Logs a value for a day, replacing that day's earlier value; entries stay in
// date order.
export function withMeasureLogged(measure: GoalMeasure, isoDate: string, value: number): GoalMeasure {
  const otherDays = measure.entries.filter((entry) => entry.date !== isoDate);
  const entries = [...otherDays, { date: isoDate, value }].sort((a, b) => a.date.localeCompare(b.date));
  return { ...measure, entries };
}
