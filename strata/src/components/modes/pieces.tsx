// Shared pieces used across the three cascade modes, ported from modes.jsx.
import type { ActivityEvent, Category, Chunk, Ops, LeveledNode, Track, WeekChunk, YearGoal } from "../../types/model";
import { MeasureTarget } from "./MeasureTarget";
import { countOf, progressOf, trackProgress, weekProgress, yearProgress } from "../../lib/progress";
import { chunksInPeriod, chunksOverlapping, groupByTrack, monthKeysWithChunks, monthSummary, weeklyChunksInMonth } from "../../lib/lenses";
import { CURRENT_PERIOD, PERIOD_KIND_LABEL, compareByPeriodStart, periodKindOf, periodOfKey, type Period } from "../../lib/periods";
import { momentumFor, streakFor } from "../../lib/activity";
import { CURRENT_WEEK, TODAY, WEEK_CATALOG, YEAR_ELAPSED } from "../../lib/calendar";
import { AddRow, Check, DeleteButton, Editable, Momentum, PacePill, ProgressBar, RescheduleMenu, StreakBadge, confirmMessage, useJustCompleted } from "../ui";
import { useState, type FocusEvent, type ReactNode } from "react";
import { PeriodPicker } from "../PeriodPicker";

// Drag-and-drop transfer key for a chunk being rescheduled.
const DND_WEEK = "application/x-strata-week";

export const dotOf = (cat: Category): string => `oklch(0.6 0.08 ${cat.hue})`;
const avgArr = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const catProgress = (cat: Category): number => avgArr(cat.goals.map(yearProgress));

export function CatHeader({ cat, activity, ops, sub }: { cat: Category; activity: ActivityEvent[]; ops: Ops; sub?: string }) {
  const streak = streakFor(activity, cat.id);
  const momentum = momentumFor(activity, cat.id);
  return (
    <header className="cat-head">
      <div className="cat-head-l">
        <span className="cat-dot" style={{ background: dotOf(cat) }} />
        <Editable as="h2" className="cat-name" value={cat.name} onChange={(v) => ops.renameCategory(cat.id, v)} />
        {sub && <span className="cat-sub">{sub}</span>}
      </div>
      <div className="cat-head-r">
        <StreakBadge count={streak} hue={cat.hue} />
        <Momentum data={momentum} hue={cat.hue} />
        <div className="cat-prog"><ProgressBar value={catProgress(cat)} width={90} /></div>
        <DeleteButton label="category" confirm={confirmMessage(cat.name, cat.goals.length, "yearly goal")} onDelete={() => ops.remove(cat.id)} />
      </div>
    </header>
  );
}

export function SubtaskList({ week, cat, ops }: { week: WeekChunk; cat: Category; ops: Ops }) {
  return (
    <div className="subtasks">
      {week.subtasks.length === 0 && (
        <div className={`subtask ${week.done ? "done" : ""}`}>
          <Check done={Boolean(week.done)} onToggle={() => ops.toggleChunkDone(week.id)} />
          <span className="subtask-title">Mark this chunk done</span>
        </div>
      )}
      {week.subtasks.map((s) => (
        <div key={s.id} className={`subtask ${s.done ? "done" : ""}`}>
          <Check done={s.done} onToggle={() => ops.toggle(s.id)} />
          <Editable value={s.title} className="subtask-title" onChange={(v) => ops.edit(s.id, v)} />
          <span className="subtask-spacer" />
          <DeleteButton label={cat.leafNoun} onDelete={() => ops.remove(s.id)} />
        </div>
      ))}
      <AddRow hue={cat.hue} label={`Add ${cat.leafNoun}`} onAdd={(t) => ops.addSubtask(week.id, t)} />
    </div>
  );
}

// Level-aware "x of y" with the right noun per category.
export function Meta({ node, cat }: { node: LeveledNode; cat?: Category | null }) {
  const c = countOf(node);
  const lbl = node.level === "year" ? (cat ? cat.trackNoun.toLowerCase() + "s" : "tracks")
    : node.level === "track" ? (cat ? cat.leafNoun + "s" : "tasks")
    : "tasks";
  return <span className="meta-count">{c.done}/{c.total} {lbl}</span>;
}

// A single scheduled chunk card (week home, month and quarter lenses, book detail).
export function ChunkCard({ week, cat, ops, context }: { week: WeekChunk; cat: Category; ops: Ops; context?: ReactNode }) {
  const complete = weekProgress(week) >= 1;
  const burst = useJustCompleted(complete);
  return (
    <article className={`week-card ${complete ? "is-complete" : ""} ${burst ? "burst" : ""}`} style={{ ["--cat" as string]: dotOf(cat) }}>
      <div className="week-card-head">
        <span className="drag-grip" draggable
          onDragStart={(e) => { e.dataTransfer.setData(DND_WEEK, week.id); e.dataTransfer.setData("text/plain", week.id); e.dataTransfer.effectAllowed = "move"; }}
          title="Drag onto a week to reschedule it to that week" aria-label="Drag to reschedule">
          <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" aria-hidden="true">
            <circle cx="2.5" cy="3" r="1.2" /><circle cx="7.5" cy="3" r="1.2" />
            <circle cx="2.5" cy="7" r="1.2" /><circle cx="7.5" cy="7" r="1.2" />
            <circle cx="2.5" cy="11" r="1.2" /><circle cx="7.5" cy="11" r="1.2" />
          </svg>
        </span>
        <span className="cat-dot sm" style={{ background: dotOf(cat) }} />
        <span className="week-card-cat">{cat.name}</span>
        <span className="period-chip">{PERIOD_KIND_LABEL[periodKindOf(week)]}</span>
        {complete && <span className="done-chip">✓ Done</span>}
        <span className="week-card-range-slot">
          <RescheduleMenu chunk={week} hue={cat.hue} onPick={(periodKey) => ops.rescheduleChunk(week.id, periodKey)} />
        </span>
        <DeleteButton label="chunk" confirm={confirmMessage(week.title, (week.subtasks || []).length, cat.leafNoun)} onDelete={() => ops.remove(week.id)} />
      </div>
      <Editable as="h3" className="week-card-title" value={week.title} onChange={(v) => ops.edit(week.id, v)} />
      {context && <div className="week-card-ctx">{context}</div>}
      <div className="week-card-prog"><ProgressBar value={weekProgress(week)} width={140} /></div>
      <SubtaskList week={week} cat={cat} ops={ops} />
    </article>
  );
}

// "↳ advances [year goal]" roll-up line.
export function RollUp({ cat, goal, showCat = true }: { cat: Category; goal: YearGoal; showCat?: boolean }) {
  return (
    <div className="gcr">
      {showCat && <><span className="cat-dot sm" style={{ background: dotOf(cat) }} /><span className="gcr-cat">{cat.name}</span></>}
      <span className="gcr-arrow mono">↳ advances</span>
      <span className="gcr-goal">{goal.title}</span>
    </div>
  );
}

// Year-goal header above a book/project breakdown.
export function GoalGroupHeader({ cat, goal, ops }: { cat: Category; goal: YearGoal; ops: Ops }) {
  return (
    <div className="group-head">
      <div className="group-head-l">
        <span className="cat-dot" style={{ background: dotOf(cat) }} />
        <div className="group-head-txt">
          <div className="group-head-eyebrow mono">{cat.name} · Yearly goal</div>
          <Editable as="h2" className="group-head-title" value={goal.title} onChange={(v) => ops.edit(goal.id, v)} />
          <MeasureTarget measure={goal.measure} onSet={(target) => ops.setGoalMeasure(goal.id, target)} onClear={() => ops.clearGoalMeasure(goal.id)} />
        </div>
      </div>
      <div className="group-head-r">
        <span className="group-head-sub">{cat.trackNoun} breakdown</span>
        <PacePill progress={yearProgress(goal)} />
        <Meta node={goal} cat={cat} />
        <ProgressBar value={yearProgress(goal)} width={120} marker={YEAR_ELAPSED} />
        <DeleteButton label="goal" confirm={confirmMessage(goal.title, (goal.tracks || []).length, cat.trackNoun.toLowerCase())} onDelete={() => ops.remove(goal.id)} />
      </div>
    </div>
  );
}

// Generic card for a year goal OR a track (book/project).
interface GoalCardProps {
  node: YearGoal | Track;
  cat: Category;
  ops: Ops;
  onOpen: () => void;
  actionLabel: string;
  badge?: string;
  note?: string;
  context?: YearGoal;
  showCat?: boolean;
  pace?: boolean;
}
export function GoalCard({ node, cat, ops, onOpen, actionLabel, badge, note, context, showCat, pace }: GoalCardProps) {
  const childCount = node.level === "year" ? node.tracks.length : node.weeks.length;
  const childNoun = node.level === "year" ? cat.trackNoun.toLowerCase() : "week";
  const delLabel = node.level === "year" ? "goal" : cat.trackNoun.toLowerCase();
  return (
    <article className="goal-card" onClick={onOpen} style={{ ["--cat" as string]: dotOf(cat) }}>
      {context && <RollUp cat={cat} goal={context} showCat={showCat} />}
      <div className="goal-card-top">
        {badge && <span className="goal-badge" style={{ background: `oklch(0.95 0.025 ${cat.hue})`, color: `oklch(0.45 0.08 ${cat.hue})` }}>{badge}</span>}
        {pace && <PacePill progress={progressOf(node)} />}
        <span className="goal-card-top-spacer" />
        <Meta node={node} cat={cat} />
        <DeleteButton label={delLabel} confirm={confirmMessage(node.title, childCount, childNoun)} onDelete={() => ops.remove(node.id)} />
      </div>
      <Editable as="h3" className="goal-card-title" value={node.title} onChange={(v) => ops.edit(node.id, v)} />
      {(note || node.note) && <p className="goal-card-note">{note || node.note}</p>}
      <div className="goal-card-foot">
        <ProgressBar value={progressOf(node)} width={150} marker={pace ? YEAR_ELAPSED : null} />
        <span className="goal-card-action">{actionLabel}</span>
      </div>
    </article>
  );
}

export interface TrackInfo {
  node: Track;
  cat: Category;
  year: YearGoal;
}

// Book detail: header + all chunks (in order of period start), whatever their period.
export function TrackDetail({ info, ops }: { info: TrackInfo; ops: Ops }) {
  const t = info.node;
  const cat = info.cat;
  const year = info.year;
  const weeks = [...(t.weeks || [])].sort(compareByPeriodStart);
  return (
    <div>
      <div className="group-head">
        <div className="group-head-l">
          <span className="cat-dot" style={{ background: dotOf(cat) }} />
          <div className="group-head-txt">
            <div className="group-head-eyebrow mono">{cat.name} · advances “{year.title}”</div>
            <Editable as="h2" className="group-head-title" value={t.title} onChange={(v) => ops.edit(t.id, v)} />
            <div className="group-head-span">{t.note ? t.note + " · " : ""}spans {t.span}</div>
          </div>
        </div>
        <div className="group-head-r">
          <span className="group-head-sub">All chunks</span>
          <Meta node={t} cat={cat} />
          <ProgressBar value={trackProgress(t)} width={120} />
          <DeleteButton label={cat.trackNoun.toLowerCase()} confirm={confirmMessage(t.title, (t.weeks || []).length, "chunk")} onDelete={() => ops.remove(t.id)} />
        </div>
      </div>
      <div className="week-cols">
        {weeks.map((w) => <ChunkCard key={w.id} week={w} cat={cat} ops={ops} context={w.month ? `Scheduled ${w.month}` : undefined} />)}
        <div className="track-add"><AddChunk onAdd={(title, periodKey) => ops.addChunk(t.id, title, periodKey)} /></div>
      </div>
    </div>
  );
}

// Composer for a new chunk in a book/project: a title plus the period it is
// scheduled for.
function AddChunk({ onAdd }: { onAdd: (title: string, periodKey: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [period, setPeriod] = useState<Period>(CURRENT_PERIOD.week);
  const addChunk = () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    onAdd(trimmedTitle, period.key);
    setTitle("");
  };
  const addAndCloseWhenFocusLeaves = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    addChunk();
    setIsOpen(false);
  };
  if (!isOpen) return <button className="addrow" onClick={() => setIsOpen(true)}><span className="addrow-plus">+</span>Add chunk</button>;
  return (
    <div className="add-chunk" onBlur={addAndCloseWhenFocusLeaves}>
      <input autoFocus value={title} placeholder="Chunk title…" aria-label="Chunk title"
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") addChunk();
          if (event.key === "Escape") { setTitle(""); setIsOpen(false); }
        }} />
      <PeriodPicker period={period} onChange={setPeriod} />
    </div>
  );
}

// A titled group of chunk cards, each labelled with its book/project and goal.
// Renders nothing when there are no chunks.
export function ChunkSection({ title, chunks, ops }: { title: string; chunks: Chunk[]; ops: Ops }) {
  if (chunks.length === 0) return null;
  return (
    <section className="chunk-sec">
      <h3 className="chunk-sec-title">{title}</h3>
      <div className="week-cols">
        {[...chunks].sort((a, b) => compareByPeriodStart(a.week, b.week)).map(({ cat, year, track, week }) => (
          <ChunkCard key={week.id} week={week} cat={cat} ops={ops}
            context={<><span className="ctx-track">{track.title}</span><span className="ctx-sep">›</span>{year.title}</>} />
        ))}
      </div>
    </section>
  );
}

const isUnfinished = (chunk: Chunk): boolean => weekProgress(chunk.week) < 1;

// Month lens: the month's monthly chunks, its weekly chunks grouped by book,
// and the chunks of the quarter it sits in; pages across history.
interface MonthLensProps {
  fcats: Category[];
  ops: Ops;
  onOpenTrack: (t: Track) => void;
  month: string; // month period key, e.g. "2026-06"
  setMonth: (monthKey: string) => void;
}
export function MonthLens({ fcats, ops, onOpenTrack, month, setMonth }: MonthLensProps) {
  const monthKeys = monthKeysWithChunks(fcats);
  const currentMonthKey = CURRENT_PERIOD.month.key;
  const curIdx = Math.max(0, monthKeys.indexOf(monthKeys.includes(month) ? month : currentMonthKey));
  const cur = periodOfKey(monthKeys[curIdx]) ?? CURRENT_PERIOD.month;
  const go = (d: number) => { const n = monthKeys[curIdx + d]; if (n) setMonth(n); };
  const groups = groupByTrack(weeklyChunksInMonth(fcats, cur));
  const monthlyChunks = chunksInPeriod(fcats, cur);
  const quarterlyChunks = chunksOverlapping(fcats, cur, "quarter");
  const sum = monthSummary(fcats, cur);
  const single = fcats.length === 1 ? fcats[0] : null;
  const trackWord = (single ? single.trackNoun.toLowerCase() : "track") + (sum.tracks === 1 ? "" : "s");
  const leafWord = single ? single.leafNoun + "s" : "tasks";
  return (
    <div>
      <div className="month-nav">
        <button className="mstep" disabled={curIdx <= 0} onClick={() => go(-1)} aria-label="Previous month">‹</button>
        <div className="month-nav-mid">
          <div className="month-nav-head">
            <span className="month-nav-title">{cur.monthName} <span className="month-nav-yr">{cur.firstDay.getFullYear()}</span></span>
            {cur.key === currentMonthKey ? <span className="month-now-chip">This month</span>
              : cur.key < currentMonthKey ? <span className="month-past-chip">History</span>
              : <span className="month-future-chip">Upcoming</span>}
          </div>
          <div className="month-pills">
            {monthKeys.map((monthKey) => (
              <button key={monthKey} className={`month-pill ${monthKey === cur.key ? "on" : ""}`} onClick={() => setMonth(monthKey)}>
                {periodOfKey(monthKey)?.monthName.slice(0, 3)}
                {monthKey === currentMonthKey && <span className="month-pill-dot" />}
              </button>
            ))}
          </div>
        </div>
        <button className="mstep" disabled={curIdx >= monthKeys.length - 1} onClick={() => go(1)} aria-label="Next month">›</button>
        <div className="month-nav-sum">
          <div className="msum">
            <span className="msum-num mono">{sum.tracks}</span>
            <span className="msum-lbl">{trackWord}<br />in motion</span>
          </div>
          <div className="msum-div" />
          <div className="msum">
            <span className="msum-num mono">{sum.done}<span className="msum-of">/{sum.total}</span></span>
            <span className="msum-lbl">{leafWord}<br />done</span>
          </div>
        </div>
      </div>
      <WeekRail ops={ops} />
      {groups.length === 0 && monthlyChunks.length === 0 && <div className="month-empty">Nothing scheduled in {cur.monthName}.</div>}
      <ChunkSection title={`Month · ${cur.label}`} chunks={monthlyChunks} ops={ops} />
      {groups.map((g) => (
        <section className="book-sec" key={g.track.id}>
          <header className="book-sec-head">
            <button className="book-sec-l" onClick={() => onOpenTrack(g.track)} title="Open full book">
              <span className="cat-dot" style={{ background: dotOf(g.cat) }} />
              <div>
                <h3 className="book-sec-title">{g.track.title}</h3>
                <RollUp cat={g.cat} goal={g.year} />
              </div>
            </button>
            <div className="book-sec-r">
              <span className="book-sec-count mono">{g.weeks.length} {g.weeks.length === 1 ? "week" : "weeks"} in {cur.monthName}</span>
              <Meta node={g.track} cat={g.cat} />
              <ProgressBar value={trackProgress(g.track)} width={110} />
            </div>
          </header>
          <div className="week-cols">
            {[...g.weeks].sort(compareByPeriodStart).map((w) => (
              <ChunkCard key={w.id} week={w} cat={g.cat} ops={ops} />
            ))}
          </div>
        </section>
      ))}
      <ChunkSection title="Quarter" chunks={quarterlyChunks} ops={ops} />
    </div>
  );
}

// Drop target for drag-to-reschedule: a horizontal strip of weeks. Dropping a
// dragged chunk card onto a cell reschedules it to that week.
export function WeekRail({ ops }: { ops: Ops }) {
  const [over, setOver] = useState<string | null>(null);
  const idx = WEEK_CATALOG.findIndex((w) => w.iso === CURRENT_WEEK);
  const start = Math.max(0, (idx < 0 ? 0 : idx) - 2);
  const weeks = WEEK_CATALOG.slice(start, start + 15);
  return (
    <div className="week-rail" aria-label="Drag a card onto a week to reschedule it">
      <span className="week-rail-hint mono">Drag →</span>
      {weeks.map((w) => (
        <div key={w.iso}
          className={`week-rail-cell ${w.iso === CURRENT_WEEK ? "now" : ""} ${over === w.iso ? "over" : ""}`}
          onDragOver={(e) => { e.preventDefault(); if (over !== w.iso) setOver(w.iso); }}
          onDragLeave={() => setOver((o) => (o === w.iso ? null : o))}
          onDrop={(e) => {
            e.preventDefault();
            setOver(null);
            const id = e.dataTransfer.getData(DND_WEEK) || e.dataTransfer.getData("text/plain");
            if (id) ops.rescheduleChunk(id, w.iso);
          }}>
          <span className="week-rail-range mono">{w.range}</span>
          <span className="week-rail-mo">{w.month.slice(0, 3)}{w.iso === CURRENT_WEEK ? " · now" : ""}</span>
        </div>
      ))}
    </div>
  );
}

// Week home: this week's chunks across books, then the unfinished monthly and
// quarterly chunks whose period contains this week.
export function WeekHome({ fcats, ops }: { fcats: Category[]; ops: Ops }) {
  const thisWeek = CURRENT_PERIOD.week;
  const weeklyChunks = chunksInPeriod(fcats, thisWeek);
  return (
    <div className="week-home">
      <div className="week-banner">
        <div>
          <div className="week-banner-eyebrow mono">This week · {CURRENT_WEEK.replace(/^\d{4}-/, "")}</div>
          <div className="week-banner-title">{thisWeek.label} — what to do now</div>
        </div>
        <div className="week-banner-today">Today<span>{TODAY}</span></div>
      </div>
      <WeekRail ops={ops} />
      <div className="week-cols">
        {weeklyChunks.map(({ cat, year, track, week }) => (
          <ChunkCard key={week.id} week={week} cat={cat} ops={ops}
            context={<><span className="ctx-track">{track.title}</span><span className="ctx-sep">›</span>{year.title}</>} />
        ))}
      </div>
      <ChunkSection title="This month" chunks={chunksOverlapping(fcats, thisWeek, "month").filter(isUnfinished)} ops={ops} />
      <ChunkSection title="This quarter" chunks={chunksOverlapping(fcats, thisWeek, "quarter").filter(isUnfinished)} ops={ops} />
    </div>
  );
}
