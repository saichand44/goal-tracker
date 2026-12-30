// Calendar — computed from the actual current date when the app loads, so the
// Week "what to do now", the Month lens, and the pace signal track real time.

const MONTHS_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTHS_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS_ABBR = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_MS = 86_400_000;

const pad2 = (n: number): string => String(n).padStart(2, "0");
const dateOnly = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, days: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);

// ISO-8601 week (the week is owned by the year containing its Thursday).
function isoWeekId(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day); // shift to this week's Thursday
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
  return `${d.getUTCFullYear()}-W${pad2(week)}`;
}

const mondayOf = (date: Date): Date => addDays(date, -((date.getDay() || 7) - 1));

// "Jun 15–21" within a month, "Jun 29–Jul 5" across months.
function rangeLabel(monday: Date): string {
  const sunday = addDays(monday, 6);
  const start = `${MONTHS_ABBR[monday.getMonth()]} ${monday.getDate()}`;
  const end = monday.getMonth() === sunday.getMonth()
    ? `${sunday.getDate()}`
    : `${MONTHS_ABBR[sunday.getMonth()]} ${sunday.getDate()}`;
  return `${start}–${end}`;
}

// A week's month = the month of its Thursday (matches ISO ownership).
const monthOf = (monday: Date): string => MONTHS_FULL[addDays(monday, 3).getMonth()];

function dayOfYear(d: Date): number {
  return Math.floor((dateOnly(d).getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / DAY_MS);
}
const daysInYear = (y: number): number => ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365);

const NOW = new Date();

export const CURRENT_YEAR = NOW.getFullYear();
export const CURRENT_WEEK = isoWeekId(NOW);
export const CURRENT_MONTH = MONTHS_FULL[NOW.getMonth()];
export const TODAY = `${WEEKDAYS_ABBR[NOW.getDay()]} ${MONTHS_ABBR[NOW.getMonth()]} ${NOW.getDate()}`;

export interface WeekDay {
  isoDate: string; // local "YYYY-MM-DD", the key used in habitCompletions
  weekdayLabel: string; // "Mon"
  dayOfMonth: number;
  isToday: boolean;
}

const isoDateOf = (d: Date): string => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

// Monday through Sunday of the week containing today.
function buildCurrentWeekDays(): WeekDay[] {
  const monday = mondayOf(NOW);
  const todayIsoDate = isoDateOf(NOW);
  return Array.from({ length: 7 }, (_, offset) => {
    const day = addDays(monday, offset);
    const isoDate = isoDateOf(day);
    return {
      isoDate,
      weekdayLabel: WEEKDAYS_ABBR[day.getDay()],
      dayOfMonth: day.getDate(),
      isToday: isoDate === todayIsoDate,
    };
  });
}

export const CURRENT_WEEK_DAYS: WeekDay[] = buildCurrentWeekDays();

// Fraction of the year elapsed — drives the pace / "on track" signal.
export const YEAR_ELAPSED = dayOfYear(NOW) / daysInYear(NOW.getFullYear());

export interface WeekMeta {
  iso: string;
  range: string;
  month: string;
}

// Rolling catalog of schedulable weeks: 12 weeks back through 24 weeks ahead.
function buildWeekCatalog(): WeekMeta[] {
  const base = mondayOf(NOW);
  const weeks: WeekMeta[] = [];
  for (let i = -12; i <= 24; i++) {
    const monday = addDays(base, i * 7);
    weeks.push({ iso: isoWeekId(monday), range: rangeLabel(monday), month: monthOf(monday) });
  }
  return weeks;
}

export const WEEK_CATALOG: WeekMeta[] = buildWeekCatalog();

export const weekMeta = (iso: string): WeekMeta | null =>
  WEEK_CATALOG.find((w) => w.iso === iso) || null;

export const MONTH_ORDER = MONTHS_FULL;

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

export const LEVEL_LABEL: Record<string, string> = {
  year: "Year",
  month: "Month",
  week: "Week",
};
