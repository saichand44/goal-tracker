// Calendar constants, the schedulable-week catalog, and the pace signal.
// Framework-agnostic — ported verbatim from the prototype's data.jsx.

export const CURRENT_WEEK = "2026-W25"; // Jun 15–21, 2026 (today = Sun Jun 21)
export const CURRENT_MONTH = "June";
export const TODAY = "Sun Jun 21";

// How far through the year we are (Jun 21 ≈ day 172) — drives the pace signal.
// TODO: in production derive this from new Date() (day-of-year / 365).
export const YEAR_ELAPSED = 172 / 365;

export type PaceTone = "ahead" | "ontrack" | "behind";
export interface Pace {
  label: string;
  tone: PaceTone;
}

export function paceOf(progress: number): Pace {
  const delta = progress - YEAR_ELAPSED;
  if (delta >= 0.06) return { label: "Ahead", tone: "ahead" };
  if (delta <= -0.1) return { label: "Behind", tone: "behind" };
  return { label: "On track", tone: "ontrack" };
}

export interface WeekMeta {
  iso: string;
  range: string;
  month: string;
}

// Real 2026 ISO weeks available for scheduling / rescheduling a chunk.
export const WEEK_CATALOG: WeekMeta[] = [
  { iso: "2026-W18", range: "Apr 27–May 3", month: "May" },
  { iso: "2026-W19", range: "May 4–10", month: "May" },
  { iso: "2026-W20", range: "May 11–17", month: "May" },
  { iso: "2026-W21", range: "May 18–24", month: "May" },
  { iso: "2026-W22", range: "May 25–31", month: "May" },
  { iso: "2026-W23", range: "Jun 1–7", month: "June" },
  { iso: "2026-W24", range: "Jun 8–14", month: "June" },
  { iso: "2026-W25", range: "Jun 15–21", month: "June" },
  { iso: "2026-W26", range: "Jun 22–28", month: "June" },
  { iso: "2026-W27", range: "Jun 29–Jul 5", month: "July" },
  { iso: "2026-W28", range: "Jul 6–12", month: "July" },
  { iso: "2026-W29", range: "Jul 13–19", month: "July" },
  { iso: "2026-W30", range: "Jul 20–26", month: "July" },
  { iso: "2026-W31", range: "Jul 27–Aug 2", month: "August" },
  { iso: "2026-W32", range: "Aug 3–9", month: "August" },
  { iso: "2026-W33", range: "Aug 10–16", month: "August" },
  { iso: "2026-W34", range: "Aug 17–23", month: "August" },
  { iso: "2026-W35", range: "Aug 24–30", month: "August" },
];

export const weekMeta = (iso: string): WeekMeta | null =>
  WEEK_CATALOG.find((w) => w.iso === iso) || null;

export const MONTH_ORDER = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const LEVEL_LABEL: Record<string, string> = {
  year: "Year",
  month: "Month",
  week: "Week",
};
