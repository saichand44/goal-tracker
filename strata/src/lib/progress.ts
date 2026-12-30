// Pure progress rollups + counts. Progress follows the checked sub-tasks, never
// the calendar, so non-contiguous scheduling and revisiting a track stay correct.
// A measured goal is the exception: its progress follows its logged number.
import type { LeveledNode, Subtask, Track, WeekChunk, YearGoal } from "../types/model";
import { measureProgress } from "./measure";

const average = (xs: number[]): number =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;

const trackLeaves = (track: Track): Subtask[] =>
  (track.weeks || []).flatMap((week) => week.subtasks || []);

export const weekProgress = (week: WeekChunk): number => {
  const subtasks = week.subtasks || [];
  return subtasks.length ? subtasks.filter((s) => s.done).length / subtasks.length : 0;
};

export const trackProgress = (track: Track): number => {
  const leaves = trackLeaves(track);
  return leaves.length ? leaves.filter((s) => s.done).length / leaves.length : 0;
};

export const yearProgress = (year: YearGoal): number =>
  year.measure ? measureProgress(year.measure) : average((year.tracks || []).map(trackProgress));

export const progressOf = (node: LeveledNode): number => {
  if (node.level === "week") return weekProgress(node);
  if (node.level === "track") return trackProgress(node);
  return yearProgress(node);
};

export interface Count {
  done: number;
  total: number;
}

const weekCount = (week: WeekChunk): Count => ({
  done: (week.subtasks || []).filter((s) => s.done).length,
  total: (week.subtasks || []).length,
});

const trackCount = (track: Track): Count => {
  const leaves = trackLeaves(track);
  return { done: leaves.filter((s) => s.done).length, total: leaves.length };
};

const yearCount = (year: YearGoal): Count => ({
  done: (year.tracks || []).filter((t) => trackProgress(t) >= 1).length,
  total: (year.tracks || []).length,
});

export const countOf = (node: LeveledNode): Count => {
  if (node.level === "week") return weekCount(node);
  if (node.level === "track") return trackCount(node);
  return yearCount(node);
};
