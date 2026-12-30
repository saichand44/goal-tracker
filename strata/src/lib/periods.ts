// Scheduling periods. A chunk of tasks is scheduled for a week, a month or a
// quarter; its key ("2027-W02" | "2027-01" | "2027-Q1") is the only thing
// stored, and everything else about the period is derived from the key.
import type { PeriodKind, WeekChunk } from "../types/model";
import { CURRENT_WEEK, MONTHS_FULL, NOW, WEEK_CATALOG, addDays, mondayOf, monthOf, rangeLabel } from "./calendar";

export interface Period {
  kind: PeriodKind;
  key: string;
  label: string; // "Jan 11–17" | "January 2027" | "Q1 2027"
  monthName: string; // the month a week or month period belongs to; "" for a quarter
  firstDay: Date;
  lastDay: Date;
}

export const PERIOD_KINDS: PeriodKind[] = ["week", "month", "quarter"];

export const PERIOD_KIND_LABEL: Record<PeriodKind, string> = {
  week: "Week",
  month: "Month",
  quarter: "Quarter",
};

const MONTHS_PER_QUARTER = 3;
const WEEK_KEY = /^(\d{4})-W(\d{2})$/;
const MONTH_KEY = /^(\d{4})-(\d{2})$/;
const QUARTER_KEY = /^(\d{4})-Q([1-4])$/;

export function periodOfKey(key: string): Period | null {
  const weekMatch = WEEK_KEY.exec(key);
  if (weekMatch) return weekPeriod(key, mondayOfIsoWeek(Number(weekMatch[1]), Number(weekMatch[2])));
  const monthMatch = MONTH_KEY.exec(key);
  if (monthMatch) return monthPeriod(new Date(Number(monthMatch[1]), Number(monthMatch[2]) - 1, 1));
  const quarterMatch = QUARTER_KEY.exec(key);
  if (quarterMatch) return quarterPeriod(new Date(Number(quarterMatch[1]), (Number(quarterMatch[2]) - 1) * MONTHS_PER_QUARTER, 1));
  return null;
}

// ISO week 1 is the week containing January 4th.
function mondayOfIsoWeek(isoYear: number, weekNumber: number): Date {
  return addDays(mondayOf(new Date(isoYear, 0, 4)), (weekNumber - 1) * 7);
}

function weekPeriod(key: string, monday: Date): Period {
  return { kind: "week", key, label: rangeLabel(monday), monthName: monthOf(monday), firstDay: monday, lastDay: addDays(monday, 6) };
}

function monthPeriod(dayInMonth: Date): Period {
  const year = dayInMonth.getFullYear();
  const monthIndex = dayInMonth.getMonth();
  return {
    kind: "month",
    key: `${year}-${String(monthIndex + 1).padStart(2, "0")}`,
    label: `${MONTHS_FULL[monthIndex]} ${year}`,
    monthName: MONTHS_FULL[monthIndex],
    firstDay: new Date(year, monthIndex, 1),
    lastDay: new Date(year, monthIndex + 1, 0),
  };
}

function quarterPeriod(dayInQuarter: Date): Period {
  const year = dayInQuarter.getFullYear();
  const quarterIndex = Math.floor(dayInQuarter.getMonth() / MONTHS_PER_QUARTER);
  return {
    kind: "quarter",
    key: `${year}-Q${quarterIndex + 1}`,
    label: `Q${quarterIndex + 1} ${year}`,
    monthName: "",
    firstDay: new Date(year, quarterIndex * MONTHS_PER_QUARTER, 1),
    lastDay: new Date(year, (quarterIndex + 1) * MONTHS_PER_QUARTER, 0),
  };
}

export const periodOf = (chunk: WeekChunk): Period | null => periodOfKey(chunk.iso);

export const periodKindOf = (chunk: WeekChunk): PeriodKind => chunk.period ?? "week";

// The scheduling fields a chunk stores for a period.
export function chunkSchedule(period: Period): Pick<WeekChunk, "period" | "iso" | "month" | "range"> {
  return { period: period.kind, iso: period.key, month: period.monthName, range: period.label };
}

export const periodsOverlap = (a: Period, b: Period): boolean =>
  a.firstDay <= b.lastDay && b.firstDay <= a.lastDay;

// The month a week or month period is filed under: a week belongs to the
// month of its Thursday (ISO ownership). A quarter has none.
export function homeMonthOf(period: Period): Period | null {
  if (period.kind === "quarter") return null;
  return period.kind === "month" ? period : monthPeriod(addDays(period.firstDay, 3));
}

export function monthsOfQuarter(quarter: Period): Period[] {
  return Array.from({ length: MONTHS_PER_QUARTER }, (_, offset) =>
    monthPeriod(new Date(quarter.firstDay.getFullYear(), quarter.firstDay.getMonth() + offset, 1))
  );
}

// Orders chunks by when their period starts; on a tie the narrower period
// comes first. Chunks with an unreadable key go last.
export function compareByPeriodStart(a: WeekChunk, b: WeekChunk): number {
  return compareByPeriodDay(a, b, (period) => period.firstDay);
}

// Orders chunks by when their period ends (what is due first); same tie-break.
export function compareByPeriodEnd(a: WeekChunk, b: WeekChunk): number {
  return compareByPeriodDay(a, b, (period) => period.lastDay);
}

function compareByPeriodDay(a: WeekChunk, b: WeekChunk, dayOf: (period: Period) => Date): number {
  const periodA = periodOf(a);
  const periodB = periodOf(b);
  if (!periodA || !periodB) return Number(!periodA) - Number(!periodB);
  return (
    dayOf(periodA).getTime() - dayOf(periodB).getTime() ||
    PERIOD_KINDS.indexOf(periodA.kind) - PERIOD_KINDS.indexOf(periodB.kind)
  );
}

export const CURRENT_PERIOD: Record<PeriodKind, Period> = {
  week: periodOfKey(CURRENT_WEEK)!,
  month: monthPeriod(NOW),
  quarter: quarterPeriod(NOW),
};

const MONTHS_BACK = 3;
const MONTHS_AHEAD = 12;
const QUARTERS_BACK = 1;
const QUARTERS_AHEAD = 4;

// The periods offered when scheduling or rescheduling a chunk.
export const PERIOD_CATALOG: Record<PeriodKind, Period[]> = {
  week: WEEK_CATALOG.map((week) => periodOfKey(week.iso)!),
  month: Array.from({ length: MONTHS_BACK + MONTHS_AHEAD + 1 }, (_, index) =>
    monthPeriod(new Date(NOW.getFullYear(), NOW.getMonth() + index - MONTHS_BACK, 1))
  ),
  quarter: Array.from({ length: QUARTERS_BACK + QUARTERS_AHEAD + 1 }, (_, index) =>
    quarterPeriod(new Date(NOW.getFullYear(), NOW.getMonth() + (index - QUARTERS_BACK) * MONTHS_PER_QUARTER, 1))
  ),
};
