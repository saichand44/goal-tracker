// Logs today's value of a measured goal from its card on the home screen.
import { useState } from "react";
import type { GoalMeasure } from "../../types/model";
import { latestMeasureValue } from "../../lib/measure";

export function MeasureLog({ measure, onLog }: { measure: GoalMeasure; onLog: (value: number) => void }) {
  const [draft, setDraft] = useState("");
  const draftValue = Number.parseFloat(draft);
  const isDraftValid = !Number.isNaN(draftValue);
  const log = () => {
    if (!isDraftValid) return;
    onLog(draftValue);
    setDraft("");
  };
  return (
    <div className="measure-log">
      <input type="number" step="any" inputMode="decimal" value={draft} aria-label={`Today's value in ${measure.unit}`}
        placeholder={String(latestMeasureValue(measure))}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Enter") log(); }} />
      <span>{measure.unit}</span>
      <button className="goal-row-action" disabled={!isDraftValid} onClick={log}>Log today</button>
    </div>
  );
}
