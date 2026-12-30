// The "Next up" list: for each yearly goal, the first unfinished sub-task of
// the chunk that is due first. Goals with nothing left to do are not listed.
import type { Category, Subtask, WeekChunk, YearGoal } from "../types/model";
import { compareByPeriodEnd } from "./periods";

export interface NextTask {
  category: Category;
  goal: YearGoal;
  chunk: WeekChunk;
  subtask: Subtask;
}

export function nextTasksByGoal(categories: Category[]): NextTask[] {
  return categories.flatMap((category) =>
    category.goals.flatMap((goal) => {
      const next = firstUnfinishedSubtask(goal);
      return next ? [{ category, goal, ...next }] : [];
    })
  );
}

// Chunks are taken in order of period end, so the chunk due first with open
// work wins regardless of which track it belongs to.
function firstUnfinishedSubtask(goal: YearGoal): { chunk: WeekChunk; subtask: Subtask } | null {
  const chunksInScheduleOrder = goal.tracks.flatMap((track) => track.weeks).sort(compareByPeriodEnd);
  for (const chunk of chunksInScheduleOrder) {
    const subtask = chunk.subtasks.find((candidate) => !candidate.done);
    if (subtask) return { chunk, subtask };
  }
  return null;
}
