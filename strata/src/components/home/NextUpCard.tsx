// "Next up" card: the next unfinished sub-task of each yearly goal, tickable
// in place. A ticked task lingers briefly (struck through, un-tickable) before
// the goal's following task takes its row.
import { useEffect, useRef, useState } from "react";
import type { Category } from "../../types/model";
import type { NextTask } from "../../lib/nextTask";
import { TickIcon } from "./TickIcon";

const LINGER_MS = 1600;

interface NextUpCardProps {
  categories: Category[];
  nextTasks: NextTask[];
  onToggleSubtask: (subtaskId: string) => void;
  onOpenGoals: () => void;
}

export function NextUpCard({ categories, nextTasks, onToggleSubtask, onOpenGoals }: NextUpCardProps) {
  const [lingeringByGoalId, setLingeringByGoalId] = useState<Record<string, NextTask>>({});
  const lingerTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  useEffect(() => () => Object.values(lingerTimers.current).forEach(clearTimeout), []);

  const stopLingering = (goalId: string) => {
    clearTimeout(lingerTimers.current[goalId]);
    delete lingerTimers.current[goalId];
    setLingeringByGoalId(({ [goalId]: _finished, ...others }) => others);
  };
  const complete = (task: NextTask) => {
    onToggleSubtask(task.subtask.id);
    setLingeringByGoalId((lingering) => ({ ...lingering, [task.goal.id]: task }));
    lingerTimers.current[task.goal.id] = setTimeout(() => stopLingering(task.goal.id), LINGER_MS);
  };
  const undoComplete = (task: NextTask) => {
    onToggleSubtask(task.subtask.id);
    stopLingering(task.goal.id);
  };

  const nextTaskByGoalId = new Map(nextTasks.map((task) => [task.goal.id, task]));
  const rows = categories.flatMap((category) =>
    category.goals.flatMap((goal) => {
      const lingering = lingeringByGoalId[goal.id];
      const task = lingering ?? nextTaskByGoalId.get(goal.id);
      return task ? [{ task, isCompleted: Boolean(lingering) }] : [];
    })
  );

  return (
    <aside className="next-up">
      <div className="next-up-head">Next up<small>one per goal</small></div>
      {rows.length === 0 ? (
        <div className="next-up-empty">
          <p>No open tasks. Add one with “+ task” on a goal and it shows up here.</p>
          <button onClick={onOpenGoals}>Open goals →</button>
        </div>
      ) : (
        <div className="next-up-list">
          {rows.map(({ task, isCompleted }, rowIndex) => (
            <div key={task.goal.id} className={`next-up-item ${isCompleted ? "is-completed" : ""}`} style={{ ["--row" as string]: rowIndex }}>
              <button className="next-up-tick" aria-label={isCompleted ? "Mark not done" : "Mark done"} aria-pressed={isCompleted}
                onClick={() => (isCompleted ? undoComplete(task) : complete(task))}>
                <TickIcon />
              </button>
              <div>
                <b>{task.subtask.title}</b>
                <small>{task.goal.title} · {task.chunk.range}</small>
              </div>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
