// Quick add: files a task under a yearly goal for the current week, month or
// quarter, creating the book/project and the chunk when the goal does not have
// them yet.
import type { Category, PeriodKind, Track, WeekChunk, YearGoal } from "../types/model";
import { CURRENT_MONTH } from "./calendar";
import { CURRENT_PERIOD, chunkSchedule, type Period } from "./periods";
import { clone, uid } from "./tree";

const GENERAL_TRACK_TITLE = "General";

export function withQuickTask(categories: Category[], goalId: string, trackId: string | null, title: string, periodKind: PeriodKind): Category[] {
  const nextCategories = clone(categories);
  const goal = nextCategories.flatMap((category) => category.goals).find((candidate) => candidate.id === goalId);
  if (!goal) return categories;
  const chunk = chunkScheduledFor(trackForQuickTask(goal, trackId), CURRENT_PERIOD[periodKind]);
  delete chunk.done;
  chunk.subtasks.push({ id: uid("t"), title, done: false });
  return nextCategories;
}

// The chosen track, else the goal's first one, else a "General" track made here.
function trackForQuickTask(goal: YearGoal, trackId: string | null): Track {
  const existingTrack = goal.tracks.find((track) => track.id === trackId) ?? goal.tracks[0];
  if (existingTrack) return existingTrack;
  const generalTrack: Track = { id: uid("k"), level: "track", title: GENERAL_TRACK_TITLE, span: CURRENT_MONTH.slice(0, 3), note: "", weeks: [] };
  goal.tracks.push(generalTrack);
  return generalTrack;
}

function chunkScheduledFor(track: Track, period: Period): WeekChunk {
  const existingChunk = track.weeks.find((chunk) => chunk.iso === period.key);
  if (existingChunk) return existingChunk;
  const title = period.kind === "week" ? `Week of ${period.label}` : period.label;
  const chunk: WeekChunk = { id: uid("w"), level: "week", title, ...chunkSchedule(period), subtasks: [] };
  track.weeks.push(chunk);
  return chunk;
}
