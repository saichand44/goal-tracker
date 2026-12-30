// Home screen: the yearly goal list beside the daily habit grid and the
// "Next up" card.
import { useMemo } from "react";
import type { Category, Habit, HabitCompletions, Ops } from "../../types/model";
import { nextTasksByGoal } from "../../lib/nextTask";
import { NextUpCard } from "./NextUpCard";
import { GoalList } from "./GoalList";
import { HabitGrid } from "./HabitGrid";

interface HomeScreenProps {
  categories: Category[];
  habits: Habit[];
  habitCompletions: HabitCompletions;
  ops: Ops;
  onOpenGoal: (goalId: string) => void;
  onOpenGoals: () => void;
}

export function HomeScreen({ categories, habits, habitCompletions, ops, onOpenGoal, onOpenGoals }: HomeScreenProps) {
  const nextTasks = useMemo(() => nextTasksByGoal(categories), [categories]);
  return (
    <div className="home">
      <div className="home-panes">
        <section>
          <h2 className="home-section-title">Yearly goals <small>{nextTasks.length} with open tasks</small></h2>
          <GoalList categories={categories} nextTasks={nextTasks} ops={ops} onOpenGoal={onOpenGoal} onOpenGoals={onOpenGoals} />
        </section>
        <div className="home-pane-stack">
          <section>
            <HabitGrid habits={habits} habitCompletions={habitCompletions} ops={ops} />
          </section>
          <NextUpCard categories={categories} nextTasks={nextTasks} onToggleSubtask={ops.toggle} onToggleChunkDone={ops.toggleChunkDone} onOpenGoals={onOpenGoals} />
        </div>
      </div>
    </div>
  );
}
