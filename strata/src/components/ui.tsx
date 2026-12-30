// Shared presentational components, ported from the prototype's ui.jsx.
import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { PeriodKind, WeekChunk } from "../types/model";
import { YEAR_ELAPSED, paceOf } from "../lib/calendar";
import { PERIOD_CATALOG, PERIOD_KINDS, PERIOD_KIND_LABEL, periodKindOf } from "../lib/periods";

// Thin linear progress bar with mono percentage; optional `marker` (0..1) draws
// an "expected pace" tick.
interface ProgressBarProps {
  value: number;
  width?: number;
  showPct?: boolean;
  height?: number;
  marker?: number | null;
}
export function ProgressBar({ value, width = 120, showPct = true, height = 5, marker = null }: ProgressBarProps) {
  const pct = Math.round(value * 100);
  return (
    <div className="pbar-wrap" style={{ width: showPct ? "auto" : width }}>
      <div className="pbar-track" style={{ width, height }}>
        <div className="pbar-fill" style={{ width: `${pct}%`, height, background: pct >= 100 ? "var(--done)" : "var(--lime-strong)" }} />
        {marker != null && marker > 0 && marker < 1 && (
          <span className="pbar-marker" style={{ left: `${Math.round(marker * 100)}%` }} title={`Expected by today: ${Math.round(marker * 100)}%`} />
        )}
      </div>
      {showPct && <span className="pbar-pct" style={{ color: pct >= 100 ? "var(--done)" : "var(--ink-2)" }}>{pct}%</span>}
    </div>
  );
}

// Pace pill — Ahead / On track / Behind, relative to how far through the year we are.
export function PacePill({ progress }: { progress: number }) {
  const p = paceOf(progress);
  return (
    <span className={`pace pace-${p.tone}`} title={`${Math.round(progress * 100)}% done vs ~${Math.round(YEAR_ELAPSED * 100)}% of the year elapsed`}>
      <span className="pace-dot" />{p.label}
    </span>
  );
}

// Fires `true` for ~1.1s the moment `complete` flips false→true (completion moment).
export function useJustCompleted(complete: boolean): boolean {
  const [burst, setBurst] = useState(false);
  const prev = useRef(complete);
  useEffect(() => {
    if (complete && !prev.current) {
      setBurst(true);
      const id = setTimeout(() => setBurst(false), 1100);
      prev.current = complete;
      return () => clearTimeout(id);
    }
    prev.current = complete;
  }, [complete]);
  return burst;
}

// Small popover to move a chunk to a different week, month or quarter.
interface RescheduleMenuProps {
  chunk: WeekChunk;
  hue?: number;
  onPick: (periodKey: string) => void;
}
export function RescheduleMenu({ chunk, hue, onPick }: RescheduleMenuProps) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<PeriodKind>(periodKindOf(chunk));
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const handler = (e: globalThis.MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);
  const accent = hue != null ? `oklch(0.55 0.085 ${hue})` : "var(--accent)";
  return (
    <span className="resched" ref={ref}>
      <button className="resched-btn mono" onClick={(e) => { e.stopPropagation(); setKind(periodKindOf(chunk)); setOpen((o) => !o); }} title="Reschedule to another week, month or quarter">
        {chunk.range}
        <svg width="9" height="9" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div className="resched-menu">
          <div className="resched-menu-head">Move to</div>
          <div className="resched-kinds">
            {PERIOD_KINDS.map((offeredKind) => (
              <button key={offeredKind} className={`resched-kind ${offeredKind === kind ? "on" : ""}`}
                onClick={(e) => { e.stopPropagation(); setKind(offeredKind); }}>
                {PERIOD_KIND_LABEL[offeredKind]}
              </button>
            ))}
          </div>
          <div className="resched-menu-list">
            {PERIOD_CATALOG[kind].map((period) => (
              <button key={period.key} className={`resched-opt ${period.key === chunk.iso ? "cur" : ""}`}
                onClick={(e) => { e.stopPropagation(); onPick(period.key); setOpen(false); }}>
                <span className="resched-opt-range">{period.label}</span>
                {kind === "week" && <span className="resched-opt-mo">{period.monthName}</span>}
                {period.key === chunk.iso && <span className="resched-opt-dot" style={{ background: accent }} />}
              </button>
            ))}
          </div>
        </div>
      )}
    </span>
  );
}

// Momentum sparkline (last 7 days).
export function Momentum({ data, hue }: { data: number[]; hue?: number }) {
  const max = Math.max(1, ...data);
  const accent = hue != null ? `oklch(0.6 0.07 ${hue})` : "var(--accent)";
  return (
    <div className="momentum" title="Tasks completed, last 7 days">
      {data.map((v, i) => (
        <div key={i} className="momentum-bar"
          style={{ height: `${20 + (v / max) * 80}%`, opacity: 0.35 + (v / max) * 0.65, background: i === data.length - 1 ? accent : "var(--faint)" }} />
      ))}
    </div>
  );
}

export function StreakBadge({ count, hue }: { count: number; hue?: number }) {
  const accent = hue != null ? `oklch(0.55 0.08 ${hue})` : "var(--accent)";
  return (
    <span className="streak" style={{ color: accent }}>
      <span className="streak-fire" aria-hidden="true">🔥</span>
      <span className="streak-num">{count}</span>
      <span className="streak-lbl">day streak</span>
    </span>
  );
}

// Animated check control.
export function Check({ done, onToggle }: { done: boolean; onToggle: () => void }) {
  return (
    <button className={`check ${done ? "is-done" : ""}`} onClick={onToggle} aria-pressed={done}>
      <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
        <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

// Inline-editable text — click to edit, Enter/blur to commit, Esc to cancel.
interface EditableProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  as?: "span" | "h2" | "h3";
}
export function Editable({ value, onChange, className, placeholder, as = "span" }: EditableProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (editing && ref.current) {
      ref.current.focus();
      ref.current.select();
    }
  }, [editing]);
  const commit = () => {
    const v = draft.trim();
    if (v) onChange(v);
    else setDraft(value);
    setEditing(false);
  };
  if (editing) {
    return (
      <input ref={ref} className={`editable-input ${className || ""}`} value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") { setDraft(value); setEditing(false); }
        }} />
    );
  }
  const Tag = as;
  return (
    <Tag className={`editable ${className || ""}`} onClick={(e) => { e.stopPropagation(); setDraft(value); setEditing(true); }} title="Click to edit">
      {value || <span className="editable-ph">{placeholder}</span>}
    </Tag>
  );
}

// Add-item inline composer (a "+ add" row that becomes an input).
interface AddRowProps {
  onAdd: (value: string) => void;
  label?: string;
  hue?: number;
}
export function AddRow({ onAdd, label = "Add sub-task" }: AddRowProps) {
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open && ref.current) ref.current.focus(); }, [open]);
  const commit = () => {
    const v = val.trim();
    if (v) onAdd(v);
    setVal("");
    setOpen(false);
  };
  if (!open) return <button className="addrow" onClick={() => setOpen(true)}><span className="addrow-plus">+</span>{label}</button>;
  return (
    <div className="addrow addrow-open">
      <span className="addrow-plus">+</span>
      <input ref={ref} value={val} placeholder={label + "…"} onChange={(e) => setVal(e.target.value)}
        onBlur={commit} onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") { setVal(""); setOpen(false); }
        }} />
    </div>
  );
}

// Builds a confirm prompt only when a node actually has sub-items; returns
// undefined for leaves (which delete instantly).
export function confirmMessage(title: string, childCount: number, childNoun: string): string | undefined {
  if (childCount <= 0) return undefined;
  return `Delete “${title}” and its ${childCount} ${childNoun}${childCount === 1 ? "" : "s"}?`;
}

// Small × control. Stops click propagation (so it never triggers the row/card it
// sits in) and optionally confirms before deleting.
interface DeleteButtonProps {
  onDelete: () => void;
  label: string;
  confirm?: string;
}
export function DeleteButton({ onDelete, label, confirm }: DeleteButtonProps) {
  const handle = (e: MouseEvent) => {
    e.stopPropagation();
    if (confirm && !window.confirm(confirm)) return;
    onDelete();
  };
  return (
    <button className="del-btn" onClick={handle} title={`Delete ${label}`} aria-label={`Delete ${label}`}>
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
        <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </button>
  );
}
