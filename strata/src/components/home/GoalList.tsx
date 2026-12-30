// Yearly goals on the home screen: one card per goal with its progress and
// next task. A card opens that goal on the Goals screen.
import type { Category } from "../../types/model";
import type { NextTask } from "../../lib/nextTask";
import { yearProgress } from "../../lib/progress";

interface GoalListProps {
  categories: Category[];
  nextTasks: NextTask[];
  onOpenGoal: (goalId: string) => void;
  onOpenGoals: () => void;
}

export function GoalList({ categories, nextTasks, onOpenGoal, onOpenGoals }: GoalListProps) {
  const nextTaskByGoalId = new Map(nextTasks.map((task) => [task.goal.id, task]));
  const goalsWithCategory = categories.flatMap((category) => category.goals.map((goal) => ({ category, goal })));
  return (
    <div className="goal-list">
      {goalsWithCategory.map(({ category, goal }, goalIndex) => {
        const percent = Math.round(yearProgress(goal) * 100);
        const nextTask = nextTaskByGoalId.get(goal.id);
        return (
          <button key={goal.id} className="goal-row" onClick={() => onOpenGoal(goal.id)}
            style={{ ["--percent" as string]: percent, ["--row" as string]: goalIndex }}>
            <span className="goal-row-text">
              <b>{goal.title}</b>
              <small>{category.name} · {nextTask ? `next: ${nextTask.subtask.title}` : "no open tasks"}</small>
            </span>
            <span className="goal-row-percent"><span className="dot-matrix">{percent}</span>%</span>
            <span className="goal-row-meter"><i /></span>
          </button>
        );
      })}
      <button className="goal-list-add" onClick={onOpenGoals}>+ New goal</button>
    </div>
  );
}
