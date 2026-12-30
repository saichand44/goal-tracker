// The "Next up" list: for each yearly goal, the first unfinished item of the
// chunk that is due first: a sub-task, or the chunk itself when it has none. Goals with nothing left to do are not listed.
import type { Category, Subtask, WeekChunk, YearGoal } from "../types/model";
import { compareByPeriodEnd } from "./periods";

export interface NextTask {
  category: Category;
  goal: YearGoal;
  chunk: WeekChunk;
  subtask: Subtask | null; // null when the chunk itself is the item to tick
}

export const nextTaskTitle = (task: NextTask): string => task.subtask?.title ?? task.chunk.title;

export function nextTasksByGoal(categories: Category[]): NextTask[] {
  return categories.flatMap((category) =>
    category.goals.flatMap((goal) => {
      const next = firstUnfinishedItem(goal);
      return next ? [{ category, goal, ...next }] : [];
    })
  );
}

// Chunks are taken in order of period end, so the chunk due first with open
// work wins regardless of which track it belongs to.
function firstUnfinishedItem(goal: YearGoal): { chunk: WeekChunk; subtask: Subtask | null } | null {
  const chunksInScheduleOrder = goal.tracks.flatMap((track) => track.weeks).sort(compareByPeriodEnd);
  for (const chunk of chunksInScheduleOrder) {
    if (chunk.subtasks.length === 0) {
      if (!chunk.done) return { chunk, subtask: null };
      continue;
    }
    const subtask = chunk.subtasks.find((candidate) => !candidate.done);
    if (subtask) return { chunk, subtask };
  }
  return null;
}
