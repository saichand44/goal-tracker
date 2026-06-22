// Tree mutation helpers + the shared id index. All mutations clone the whole
// cats array, walk it to find the node by id, mutate, and return the new array.
import type { AnyNode, Category, Track, WeekChunk, YearGoal } from "../types/model";
import { CURRENT_MONTH, CURRENT_WEEK } from "./calendar";

export const clone = <T>(value: T): T => structuredClone(value);

// Visit every node (year goal, track, week, subtask) under the categories.
export function walk(cats: Category[], visit: (node: AnyNode) => void): void {
  cats.forEach((cat) =>
    cat.goals.forEach((year) => {
      visit(year);
      (year.tracks || []).forEach((track) => {
        visit(track);
        (track.weeks || []).forEach((week) => {
          visit(week);
          (week.subtasks || []).forEach((subtask) => visit(subtask));
        });
      });
    })
  );
}

// Monotonic id generator. Bump it past restored ids on load (bumpUidCounter)
// so new items never collide with anything we loaded from the store.
let uidCounter = 0;
export const uid = (prefix: string): string => `${prefix}-${++uidCounter}`;

export function bumpUidCounter(cats: Category[]): void {
  let max = 0;
  walk(cats, (node) => {
    const match = /-(\d+)$/.exec(node.id || "");
    if (match) max = Math.max(max, Number(match[1]));
  });
  uidCounter = Math.max(uidCounter, max);
}

// Remove a node by id from wherever it lives in the tree (year goal, track,
// week, or subtask), splicing it out of its parent array. Mutates in place.
export function removeById(cats: Category[], id: string): void {
  const ci = cats.findIndex((c) => c.id === id);
  if (ci >= 0) { cats.splice(ci, 1); return; }
  for (const cat of cats) {
    const gi = cat.goals.findIndex((g) => g.id === id);
    if (gi >= 0) { cat.goals.splice(gi, 1); return; }
    for (const goal of cat.goals) {
      const ti = goal.tracks.findIndex((t) => t.id === id);
      if (ti >= 0) { goal.tracks.splice(ti, 1); return; }
      for (const track of goal.tracks) {
        const wi = track.weeks.findIndex((w) => w.id === id);
        if (wi >= 0) { track.weeks.splice(wi, 1); return; }
        for (const week of track.weeks) {
          const si = week.subtasks.findIndex((s) => s.id === id);
          if (si >= 0) { week.subtasks.splice(si, 1); return; }
        }
      }
    }
  }
}

// Find a sub-task by id and report its category + current done state — used to
// attribute a completion to the right category when toggling.
export function findSubtask(cats: Category[], sid: string): { cat: Category; done: boolean } | null {
  for (const cat of cats) {
    for (const goal of cat.goals) {
      for (const track of goal.tracks) {
        for (const week of track.weeks) {
          const sub = week.subtasks.find((s) => s.id === sid);
          if (sub) return { cat, done: sub.done };
        }
      }
    }
  }
  return null;
}

export interface IndexEntry {
  node: YearGoal | Track | WeekChunk;
  cat: Category;
  year?: YearGoal;
  track?: Track;
}

// Flat id → { node, ancestors } map for the Tabs/Columns drill-down.
export function buildIndex(cats: Category[]): Record<string, IndexEntry> {
  const byId: Record<string, IndexEntry> = {};
  cats.forEach((cat) =>
    cat.goals.forEach((year) => {
      byId[year.id] = { node: year, cat };
      (year.tracks || []).forEach((track) => {
        byId[track.id] = { node: track, cat, year };
        (track.weeks || []).forEach((week) => {
          byId[week.id] = { node: week, cat, year, track };
        });
      });
    })
  );
  return byId;
}

// Which nodes start expanded in Tree mode: all year goals + tracks/weeks that
// are live in the current month/week.
export function computeDefaultExpanded(cats: Category[]): string[] {
  const ids: string[] = [];
  cats.forEach((cat) =>
    cat.goals.forEach((year) => {
      ids.push(year.id);
      (year.tracks || []).forEach((track) => {
        if ((track.weeks || []).some((w) => w.month === CURRENT_MONTH)) ids.push(track.id);
        (track.weeks || []).forEach((week) => {
          if (week.iso === CURRENT_WEEK) ids.push(week.id);
        });
      });
    })
  );
  return ids;
}
