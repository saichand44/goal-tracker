// Calendar lenses — gather the chunks scheduled in a period, tagged with their
// parent track / year goal / category. The Quarter, Month and Week views are
// pure views computed over these; nothing about a track is pinned to the calendar.
import type { Category, Chunk, PeriodKind, TrackGroup } from "../types/model";
import { chunkDoneFlags } from "./progress";
import { CURRENT_PERIOD, homeMonthOf, periodKindOf, periodOf, periodsOverlap, type Period } from "./periods";

// Chunks scheduled for exactly this period.
export function chunksInPeriod(cats: Category[], period: Period): Chunk[] {
  return allChunks(cats).filter((chunk) => chunk.week.iso === period.key);
}

// Weekly chunks filed under a month (the month of the week's Thursday).
export function weeklyChunksInMonth(cats: Category[], month: Period): Chunk[] {
  return allChunks(cats).filter((chunk) => periodKindOf(chunk.week) === "week" && homeMonthKeyOf(chunk) === month.key);
}

// Chunks of one period kind whose period overlaps the given one.
export function chunksOverlapping(cats: Category[], period: Period, kind: PeriodKind): Chunk[] {
  return allChunks(cats).filter((chunk) => {
    const chunkPeriod = periodOf(chunk.week);
    return periodKindOf(chunk.week) === kind && chunkPeriod !== null && periodsOverlap(chunkPeriod, period);
  });
}

// Regroup a flat chunk list by track id, preserving first-seen order.
export function groupByTrack(chunks: Chunk[]): TrackGroup[] {
  const map = new Map<string, TrackGroup>();
  chunks.forEach((c) => {
    if (!map.has(c.track.id)) {
      map.set(c.track.id, { cat: c.cat, year: c.year, track: c.track, weeks: [] });
    }
    map.get(c.track.id)!.weeks.push(c.week);
  });
  return [...map.values()];
}

// Calendar-ordered keys of the months that have weekly or monthly chunks,
// always including the current month.
export function monthKeysWithChunks(cats: Category[]): string[] {
  const keys = new Set<string>([CURRENT_PERIOD.month.key]);
  allChunks(cats).forEach((chunk) => {
    const monthKey = homeMonthKeyOf(chunk);
    if (monthKey) keys.add(monthKey);
  });
  return [...keys].sort();
}

export interface MonthSummary {
  tracks: number;
  done: number;
  total: number;
}

// Per-month rollup: distinct tracks worked + leaves done/total scheduled that month.
export function monthSummary(cats: Category[], month: Period): MonthSummary {
  const chunks = [...chunksInPeriod(cats, month), ...weeklyChunksInMonth(cats, month)];
  const tracks = new Set(chunks.map((c) => c.track.id));
  let done = 0;
  let total = 0;
  chunks.forEach((c) =>
    chunkDoneFlags(c.week).forEach((isDone) => {
      total++;
      if (isDone) done++;
    })
  );
  return { tracks: tracks.size, done, total };
}

function allChunks(cats: Category[]): Chunk[] {
  return cats.flatMap((cat) =>
    cat.goals.flatMap((year) =>
      (year.tracks || []).flatMap((track) =>
        (track.weeks || []).map((week) => ({ cat, year, track, week }))
      )
    )
  );
}

function homeMonthKeyOf(chunk: Chunk): string | null {
  const chunkPeriod = periodOf(chunk.week);
  return (chunkPeriod && homeMonthOf(chunkPeriod)?.key) ?? null;
}
