// Daily habit grid: habits as rows, the current week's days as columns, and a
// computed daily score under each day. Habits are added, renamed and deleted here.
import type { Habit, HabitCompletions, Ops } from "../../types/model";
import { CURRENT_WEEK_DAYS } from "../../lib/calendar";
import { dailyHabitScore, isHabitCompletedOn } from "../../lib/habits";
import { AddRow, DeleteButton, Editable } from "../ui";
import { TickIcon } from "./TickIcon";

const STRONG_SCORE = 0.75;
const STEADY_SCORE = 0.5;

export function HabitGrid({ habits, habitCompletions, ops }: { habits: Habit[]; habitCompletions: HabitCompletions; ops: Ops }) {
  const firstDay = CURRENT_WEEK_DAYS[0];
  const lastDay = CURRENT_WEEK_DAYS[CURRENT_WEEK_DAYS.length - 1];
  const today = CURRENT_WEEK_DAYS.find((day) => day.isToday)!;
  const isTodayFullyTicked = habits.every((habit) => isHabitCompletedOn(habitCompletions, habit.id, today.isoDate));
  return (
    <>
      <h2 className="home-section-title">Daily habits
        <button className="home-action" disabled={isTodayFullyTicked} onClick={() => ops.completeAllHabitsOn(today.isoDate)}>Tick today's habits</button>
        <small>{firstDay.weekdayLabel} {firstDay.dayOfMonth} – {lastDay.weekdayLabel} {lastDay.dayOfMonth}</small></h2>
      <div className="habit-grid">
        <div className="habit-row habit-row-head">
          <span />
          {CURRENT_WEEK_DAYS.map((day) => (
            <span key={day.isoDate} className={`habit-day ${day.isToday ? "is-today" : ""}`}>
              {day.weekdayLabel}<b className="dot-matrix">{day.dayOfMonth}</b>
            </span>
          ))}
        </div>

        {habits.map((habit) => (
          <div key={habit.id} className="habit-row">
            <span className="habit-name">
              <Editable value={habit.title} onChange={(title) => ops.renameHabit(habit.id, title)} />
              <DeleteButton label="habit" confirm={`Delete “${habit.title}” and its history?`} onDelete={() => ops.removeHabit(habit.id)} />
            </span>
            {CURRENT_WEEK_DAYS.map((day) => {
              const isCompleted = isHabitCompletedOn(habitCompletions, habit.id, day.isoDate);
              return (
                <button key={day.isoDate} className={`habit-cell ${isCompleted ? "is-completed" : ""}`} aria-pressed={isCompleted}
                  aria-label={`${habit.title}, ${day.weekdayLabel} ${day.dayOfMonth}`}
                  onClick={() => ops.toggleHabitCompletion(habit.id, day.isoDate)}>
                  <TickIcon />
                </button>
              );
            })}
          </div>
        ))}

        {habits.length > 0 && (
          <div className="habit-row habit-row-score">
            <span className="habit-score-label">Daily score</span>
            {CURRENT_WEEK_DAYS.map((day) => {
              const score = dailyHabitScore(habits, habitCompletions, day.isoDate);
              return <span key={day.isoDate} className={`habit-score dot-matrix ${scoreLevel(score)}`}>{Math.round(score * 100)}</span>;
            })}
          </div>
        )}

        <AddRow label={habits.length === 0 ? "Add your first habit" : "Add habit"} onAdd={ops.addHabit} />
      </div>
    </>
  );
}

function scoreLevel(score: number): string {
  if (score >= STRONG_SCORE) return "is-strong";
  if (score >= STEADY_SCORE) return "is-steady";
  if (score > 0) return "is-low";
  return "is-empty";
}
