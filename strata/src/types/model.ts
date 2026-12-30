// The strict 5-level goal hierarchy. Only sub-tasks are directly checkable;
// every progress/count above them is computed (see lib/progress.ts).
//   Category > YearGoal > Track (a book/project) > WeekChunk > Subtask

export type Level = "year" | "track" | "week";

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export type PeriodKind = "week" | "month" | "quarter";

// A chunk of tasks scheduled for one period: a week, a month or a quarter.
export interface WeekChunk {
  id: string;
  level: "week";
  title: string;
  period?: PeriodKind; // absent means "week"
  done?: boolean; // ticked directly; only counts while the chunk has no sub-tasks
  iso: string; // scheduling key: "2026-W25" | "2026-06" | "2026-Q2"
  month: string; // month name of a week or month chunk, e.g. "June"; "" for a quarter
  range: string; // display label: "Jun 15–21" | "June 2026" | "Q2 2026"
  subtasks: Subtask[];
}

export interface Track {
  id: string;
  level: "track";
  title: string;
  span: string; // human label like "May – Jun"; NOT used for computation
  note?: string;
  weeks: WeekChunk[];
}

// One logged value of a measured goal.
export interface MeasureEntry {
  date: string; // local "YYYY-MM-DD"; one entry per day
  value: number;
}

// The number target of a measured goal, as entered by the user.
export interface MeasureTargetValues {
  startValue: number;
  targetValue: number;
  unit: string; // display label, e.g. "kg"
}

// A goal tracked by a number moving from startValue to targetValue.
export interface GoalMeasure extends MeasureTargetValues {
  entries: MeasureEntry[]; // in date order
}

export interface YearGoal {
  id: string;
  level: "year";
  title: string;
  note?: string;
  tracks: Track[];
  measure?: GoalMeasure; // when set, progress follows the number, not the tracks
}

export interface Category {
  id: string;
  name: string;
  hue: number; // OKLCH hue used to tint this category
  trackNoun: string; // "Book" | "Project"
  leafNoun: string; // "chapter" | "task"
  goals: YearGoal[];
}

// One recorded sub-task completion. Streak and momentum are computed from these
// (real activity), never stored as fixed numbers.
export interface ActivityEvent {
  date: string; // local "YYYY-MM-DD"
  categoryId: string;
}

// A daily habit. Which days it was done lives in Store.habitCompletions.
export interface Habit {
  id: string;
  title: string;
}

// Local "YYYY-MM-DD" -> ids of the habits completed that day. A day with no
// completed habit has no key.
export type HabitCompletions = Record<string, string[]>;

// Any node the mutation walker may visit.
export type AnyNode = YearGoal | Track | WeekChunk | Subtask;
// Any node carrying a `level` discriminant (everything except a Subtask).
export type LeveledNode = YearGoal | Track | WeekChunk;

export interface Store {
  year: number;
  categories: Category[];
  activity: ActivityEvent[];
  habits: Habit[];
  habitCompletions: HabitCompletions;
}

export type CatFilter = string; // "all" | a category id
export type Screen = "home" | "goals";

// A week-chunk tagged with its ancestors (produced by the calendar lenses).
export interface Chunk {
  cat: Category;
  year: YearGoal;
  track: Track;
  week: WeekChunk;
}

// A track regrouped with the chunks that fell into a given calendar period.
export interface TrackGroup {
  cat: Category;
  year: YearGoal;
  track: Track;
  weeks: WeekChunk[];
}

// The mutation set held by the root App and threaded through every screen.
export interface Ops {
  toggle(subtaskId: string): void;
  toggleChunkDone(chunkId: string): void;
  edit(id: string, title: string): void;
  addSubtask(weekId: string, title: string): void;
  quickAddTask(goalId: string, trackId: string | null, title: string, periodKind: PeriodKind): void;
  addChunk(trackId: string, title: string, periodKey: string): void;
  addTrack(yearGoalId: string, title: string): void;
  addGoal(categoryId: string, title: string): void;
  setGoalMeasure(goalId: string, target: MeasureTargetValues): void;
  clearGoalMeasure(goalId: string): void;
  logGoalMeasure(goalId: string, value: number): void;
  addCategory(name: string): void;
  renameCategory(categoryId: string, name: string): void;
  rescheduleChunk(chunkId: string, periodKey: string): void;
  remove(id: string): void;
  addHabit(title: string): void;
  renameHabit(habitId: string, title: string): void;
  removeHabit(habitId: string): void;
  toggleHabitCompletion(habitId: string, isoDate: string): void;
  completeAllHabitsOn(isoDate: string): void;
  resetAll(): void;
}
