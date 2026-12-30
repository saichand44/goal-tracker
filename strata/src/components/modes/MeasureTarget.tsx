// Sets, edits or removes the number target of a yearly goal (start value,
// target value, unit). A goal with a target takes its progress from the number.
import { useState } from "react";
import type { GoalMeasure, MeasureTargetValues } from "../../types/model";
import { latestMeasureValue } from "../../lib/measure";

interface MeasureTargetProps {
  measure?: GoalMeasure;
  onSet: (target: MeasureTargetValues) => void;
  onClear: () => void;
}

export function MeasureTarget({ measure, onSet, onClear }: MeasureTargetProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [startDraft, setStartDraft] = useState("");
  const [targetDraft, setTargetDraft] = useState("");
  const [unitDraft, setUnitDraft] = useState("");

  const startValue = Number.parseFloat(startDraft);
  const targetValue = Number.parseFloat(targetDraft);
  const isDraftValid = !Number.isNaN(startValue) && !Number.isNaN(targetValue) && startValue !== targetValue;

  const startEditing = () => {
    setStartDraft(measure ? String(measure.startValue) : "");
    setTargetDraft(measure ? String(measure.targetValue) : "");
    setUnitDraft(measure ? measure.unit : "");
    setIsEditing(true);
  };
  const save = () => {
    if (!isDraftValid) return;
    onSet({ startValue, targetValue, unit: unitDraft.trim() });
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="measure-target measure-target-form">
        <label>Start<input type="number" step="any" autoFocus value={startDraft} onChange={(event) => setStartDraft(event.target.value)} /></label>
        <label>Target<input type="number" step="any" value={targetDraft} onChange={(event) => setTargetDraft(event.target.value)} /></label>
        <label>Unit<input className="measure-target-unit" value={unitDraft} placeholder="kg" onChange={(event) => setUnitDraft(event.target.value)} /></label>
        <button className="measure-target-action is-primary" disabled={!isDraftValid} onClick={save}>Save</button>
        <button className="measure-target-action" onClick={() => setIsEditing(false)}>Cancel</button>
      </div>
    );
  }
  if (!measure) {
    return <div className="measure-target"><button className="measure-target-action" onClick={startEditing}>Set target</button></div>;
  }
  return (
    <div className="measure-target">
      <span className="measure-target-summary">
        {measure.startValue} → {measure.targetValue} {measure.unit} · now {latestMeasureValue(measure)} {measure.unit}
      </span>
      <button className="measure-target-action" onClick={startEditing}>Edit target</button>
      <button className="measure-target-action" onClick={() => { if (window.confirm("Remove the target and its logged values?")) onClear(); }}>Remove target</button>
    </div>
  );
}
