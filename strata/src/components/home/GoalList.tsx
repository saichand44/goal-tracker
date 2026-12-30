// Yearly goals on the home screen: one card per goal with its progress, its
// next task or measured value, a quick "+ task", and a value log for measured
// goals. A card opens that goal on the Goals screen.
import type { Category, Ops, YearGoal } from "../../types/model";
import type { NextTask } from "../../lib/nextTask";
import { latestMeasureValue } from "../../lib/measure";
import { yearProgress } from "../../lib/progress";
import { MeasureLog } from "./MeasureLog";
import { QuickAddTask } from "./QuickAddTask";

interface GoalListProps {
  categories: Category[];
  nextTasks: NextTask[];
  ops: Ops;
  onOpenGoal: (goalId: string) => void;
  onOpenGoals: () => void;
}

export function GoalList({ categories, nextTasks, ops, onOpenGoal, onOpenGoals }: GoalListProps) {
  const nextTaskByGoalId = new Map(nextTasks.map((task) => [task.goal.id, task]));
  const goalsWithCategory = categories.flatMap((category) => category.goals.map((goal) => ({ category, goal })));
  return (
    <div className="goal-list">
      {goalsWithCategory.map(({ category, goal }, goalIndex) => {
        const percent = Math.round(yearProgress(goal) * 100);
        const nextTask = nextTaskByGoalId.get(goal.id);
        return (
          <article key={goal.id} className="goal-row" onClick={() => onOpenGoal(goal.id)}
            style={{ ["--percent" as string]: percent, ["--row" as string]: goalIndex }}>
            <button className="goal-row-text">
              <b>{goal.title}</b>
              <small>{category.name} · {goalDetail(goal, nextTask)}</small>
            </button>
            <span className="goal-row-percent"><span className="dot-matrix">{percent}</span>%</span>
            <span className="goal-row-meter"><i /></span>
            <div className="goal-row-actions" onClick={(event) => event.stopPropagation()}>
              {goal.measure && <MeasureLog measure={goal.measure} onLog={(value) => ops.logGoalMeasure(goal.id, value)} />}
              <QuickAddTask tracks={goal.tracks} trackNoun={category.trackNoun}
                onAdd={(trackId, title, periodKind) => ops.quickAddTask(goal.id, trackId, title, periodKind)} />
            </div>
          </article>
        );
      })}
      <button className="goal-list-add" onClick={onOpenGoals}>+ New goal</button>
    </div>
  );
}

function goalDetail(goal: YearGoal, nextTask: NextTask | undefined): string {
  if (goal.measure) return `${latestMeasureValue(goal.measure)} → ${goal.measure.targetValue} ${goal.measure.unit}`;
  if (!nextTask) return "no open tasks";
  return nextTask.subtask ? `next: ${nextTask.subtask.title}` : `next: ${nextTask.chunk.title} · ${nextTask.chunk.range}`;
}
