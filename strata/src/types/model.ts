// The strict 5-level goal hierarchy. Only sub-tasks are directly checkable;
// every progress/count above them is computed (see lib/progress.ts).
//   Category > YearGoal > Track (a book/project) > WeekChunk > Subtask

export type Level = "year" | "track" | "week";

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface WeekChunk {
  id: string;
  level: "week";
  title: string;
  iso: string; // scheduling key, e.g. "2026-W25"
  month: string; // denormalized for the Month lens, e.g. "June"
  range: string; // display label, e.g. "Jun 15–21"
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

export interface YearGoal {
  id: string;
  level: "year";
  title: string;
  note?: string;
  tracks: Track[];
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
  edit(id: string, title: string): void;
  addSubtask(weekId: string, title: string): void;
  addWeek(trackId: string, title: string): void;
  addTrack(yearGoalId: string, title: string): void;
  addGoal(categoryId: string, title: string): void;
  addCategory(name: string): void;
  renameCategory(categoryId: string, name: string): void;
  rescheduleWeek(weekId: string, iso: string): void;
  remove(id: string): void;
  addHabit(title: string): void;
  renameHabit(habitId: string, title: string): void;
  removeHabit(habitId: string): void;
  toggleHabitCompletion(habitId: string, isoDate: string): void;
  completeAllHabitsOn(isoDate: string): void;
  resetAll(): void;
}
