// Pure progress rollups + counts. Progress follows the checked sub-tasks, never
// the calendar, so non-contiguous scheduling and revisiting a track stay correct.
// A measured goal is the exception: its progress follows its logged number.
// A chunk without sub-tasks counts as one item, ticked on the chunk itself.
import type { LeveledNode, Track, WeekChunk, YearGoal } from "../types/model";
import { measureProgress } from "./measure";

const average = (xs: number[]): number =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;

const doneShare = (doneFlags: boolean[]): number =>
  doneFlags.length ? doneFlags.filter(Boolean).length / doneFlags.length : 0;

// One done-flag per checkable item of a chunk: its sub-tasks, or the chunk
// itself when it has none.
export const chunkDoneFlags = (week: WeekChunk): boolean[] => {
  const subtasks = week.subtasks || [];
  return subtasks.length ? subtasks.map((s) => s.done) : [Boolean(week.done)];
};

const trackDoneFlags = (track: Track): boolean[] => (track.weeks || []).flatMap(chunkDoneFlags);

export const weekProgress = (week: WeekChunk): number => doneShare(chunkDoneFlags(week));

export const trackProgress = (track: Track): number => doneShare(trackDoneFlags(track));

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

const countOfFlags = (doneFlags: boolean[]): Count => ({ done: doneFlags.filter(Boolean).length, total: doneFlags.length });

const weekCount = (week: WeekChunk): Count => countOfFlags(chunkDoneFlags(week));

const trackCount = (track: Track): Count => countOfFlags(trackDoneFlags(track));

const yearCount = (year: YearGoal): Count => ({
  done: (year.tracks || []).filter((t) => trackProgress(t) >= 1).length,
  total: (year.tracks || []).length,
});

export const countOf = (node: LeveledNode): Count => {
  if (node.level === "week") return weekCount(node);
  if (node.level === "track") return trackCount(node);
  return yearCount(node);
};
