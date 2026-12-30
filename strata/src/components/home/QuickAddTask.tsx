// "+ task" on a yearly goal card: one line of text files a task under the goal
// for the current week, month or quarter. A goal with several books/projects
// asks which one.
import { useState, type FocusEvent } from "react";
import type { PeriodKind, Track } from "../../types/model";
import { PERIOD_KINDS } from "../../lib/periods";

interface QuickAddTaskProps {
  tracks: Track[];
  trackNoun: string;
  onAdd: (trackId: string | null, title: string, periodKind: PeriodKind) => void;
}

export function QuickAddTask({ tracks, trackNoun, onAdd }: QuickAddTaskProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [chosenTrackId, setChosenTrackId] = useState<string | null>(null);
  const [periodKind, setPeriodKind] = useState<PeriodKind>("week");
  const trackId = tracks.some((track) => track.id === chosenTrackId) ? chosenTrackId : tracks[0]?.id ?? null;

  const addTask = () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    onAdd(trackId, trimmedTitle, periodKind);
    setTitle("");
  };
  const addAndCloseWhenFocusLeaves = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    addTask();
    setIsOpen(false);
  };

  if (!isOpen) return <button className="goal-row-action" onClick={() => setIsOpen(true)}>+ task</button>;
  return (
    <div className="quick-add" onBlur={addAndCloseWhenFocusLeaves}>
      <input autoFocus value={title} placeholder={`Task for this ${periodKind}…`} aria-label={`Task for this ${periodKind}`}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") addTask();
          if (event.key === "Escape") { setTitle(""); setIsOpen(false); }
        }} />
      <select value={periodKind} aria-label="Period" onChange={(event) => setPeriodKind(event.target.value as PeriodKind)}>
        {PERIOD_KINDS.map((kind) => <option key={kind} value={kind}>this {kind}</option>)}
      </select>
      {tracks.length > 1 && (
        <select value={trackId ?? ""} aria-label={trackNoun} onChange={(event) => setChosenTrackId(event.target.value)}>
          {tracks.map((track) => <option key={track.id} value={track.id}>{track.title}</option>)}
        </select>
      )}
    </div>
  );
}
