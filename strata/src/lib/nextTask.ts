// The "Next up" list: for each yearly goal, its first unfinished sub-task in
// schedule order. Goals with nothing left to do are not listed.
import type { Category, Subtask, YearGoal } from "../types/model";

export interface NextTask {
  category: Category;
  goal: YearGoal;
  subtask: Subtask;
}

export function nextTasksByGoal(categories: Category[]): NextTask[] {
  return categories.flatMap((category) =>
    category.goals.flatMap((goal) => {
      const subtask = firstUnfinishedSubtask(goal);
      return subtask ? [{ category, goal, subtask }] : [];
    })
  );
}

// Weeks are compared by ISO id ("2026-W25"), so the earliest scheduled week
// with open work wins regardless of which track it belongs to.
function firstUnfinishedSubtask(goal: YearGoal): Subtask | null {
  const weeksInScheduleOrder = goal.tracks
    .flatMap((track) => track.weeks)
    .sort((a, b) => a.iso.localeCompare(b.iso));
  for (const week of weeksInScheduleOrder) {
    const unfinished = week.subtasks.find((subtask) => !subtask.done);
    if (unfinished) return unfinished;
  }
  return null;
}
