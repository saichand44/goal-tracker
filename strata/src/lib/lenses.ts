// Calendar lenses — gather the week-chunks scheduled in a period, tagged with
// their parent track / year goal / category. The Month and Week views are pure
// views computed over these; nothing about a track is pinned to the calendar.
import type { Category, Chunk, TrackGroup } from "../types/model";
import { MONTH_ORDER } from "./calendar";

export function chunksInMonth(cats: Category[], month: string): Chunk[] {
  const out: Chunk[] = [];
  cats.forEach((cat) =>
    cat.goals.forEach((year) =>
      (year.tracks || []).forEach((track) =>
        (track.weeks || []).forEach((week) => {
          if (week.month === month) out.push({ cat, year, track, week });
        })
      )
    )
  );
  return out;
}

export function chunksInWeek(cats: Category[], iso: string): Chunk[] {
  const out: Chunk[] = [];
  cats.forEach((cat) =>
    cat.goals.forEach((year) =>
      (year.tracks || []).forEach((track) =>
        (track.weeks || []).forEach((week) => {
          if (week.iso === iso) out.push({ cat, year, track, week });
        })
      )
    )
  );
  return out;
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

// Calendar-ordered list of months that actually have scheduled chunks.
export function monthsWithChunks(cats: Category[]): string[] {
  const set = new Set<string>();
  cats.forEach((cat) =>
    cat.goals.forEach((year) =>
      (year.tracks || []).forEach((track) =>
        (track.weeks || []).forEach((week) => set.add(week.month))
      )
    )
  );
  return MONTH_ORDER.filter((m) => set.has(m));
}

export interface MonthSummary {
  tracks: number;
  done: number;
  total: number;
}

// Per-month rollup: distinct tracks worked + leaves done/total scheduled that month.
export function monthSummary(cats: Category[], month: string): MonthSummary {
  const chunks = chunksInMonth(cats, month);
  const tracks = new Set(chunks.map((c) => c.track.id));
  let done = 0;
  let total = 0;
  chunks.forEach((c) =>
    (c.week.subtasks || []).forEach((s) => {
      total++;
      if (s.done) done++;
    })
  );
  return { tracks: tracks.size, done, total };
}
