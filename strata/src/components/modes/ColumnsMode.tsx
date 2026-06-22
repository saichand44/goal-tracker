// MODE C — Miller columns (Year goals | Books/Projects | Weeks + tasks).
import { useState } from "react";
import type { Category, LeveledNode, Ops } from "../../types/model";
import { buildIndex } from "../../lib/tree";
import { progressOf, weekProgress } from "../../lib/progress";
import { DeleteButton, Disclosure, Editable, ProgressBar, confirmMessage } from "../ui";
import { Meta, SubtaskList } from "./pieces";
import type { Ops } from "../../types/model";

interface ColItemProps {
  active: boolean;
  node: LeveledNode;
  hue: number;
  onClick: () => void;
  title: string;
  lvlText: string;
  metaCat: Category;
  ops: Ops;
}
// metaCat is passed explicitly (the prototype stashed it on the data node as
// `__cat`; threading it through props keeps the data model clean).
function ColItem({ active, node, hue, onClick, title, lvlText, metaCat, ops }: ColItemProps) {
  const childCount = node.level === "year" ? node.tracks.length : node.level === "track" ? node.weeks.length : 0;
  const childNoun = node.level === "year" ? metaCat.trackNoun.toLowerCase() : "week";
  const delLabel = node.level === "year" ? "goal" : metaCat.trackNoun.toLowerCase();
  return (
    <div className={`colitem ${active ? "active" : ""}`} onClick={onClick} role="button" tabIndex={0}>
      <div className="colitem-top">
        <span className="colitem-lvl mono" style={{ color: `oklch(0.5 0.06 ${hue})` }}>{lvlText}</span>
        <span className="colitem-top-r">
          <Meta node={node} cat={metaCat} />
          <DeleteButton label={delLabel} confirm={confirmMessage(node.title, childCount, childNoun)} onDelete={() => ops.remove(node.id)} />
        </span>
      </div>
      <span className="colitem-title">{title}</span>
      <ProgressBar value={progressOf(node)} hue={hue} width={120} />
    </div>
  );
}

export function ColumnsMode({ cats, ops, catFilter }: { cats: Category[]; ops: Ops; catFilter: string }) {
  const fcats = catFilter === "all" ? cats : cats.filter((c) => c.id === catFilter);
  const allYears = fcats.flatMap((cat) => cat.goals.map((y) => ({ cat, y })));
  const [selY, setSelY] = useState<string | null>(allYears[0] ? allYears[0].y.id : null);
  const [selT, setSelT] = useState<string | null>(null);
  const [selW, setSelW] = useState<string | null>(null);

  const idx = buildIndex(cats);
  const yInfo = selY ? idx[selY] : null;
  const tInfo = selT ? idx[selT] : null;
  const tracks = yInfo && yInfo.node.level === "year" ? yInfo.node.tracks || [] : [];
  const weeks = tInfo && tInfo.node.level === "track" ? [...(tInfo.node.weeks || [])].sort((a, b) => a.iso.localeCompare(b.iso)) : [];
  const cat = yInfo ? yInfo.cat : null;

  return (
    <div className="miller">
      <div className="mcol">
        <div className="mcol-head">Year goals</div>
        <div className="mcol-body">
          {allYears.map(({ cat: yc, y }) => (
            <ColItem key={y.id} node={y} hue={yc.hue} title={y.title} lvlText={yc.name} metaCat={yc} ops={ops}
              active={selY === y.id} onClick={() => { setSelY(y.id); setSelT(null); setSelW(null); }} />
          ))}
        </div>
      </div>
      <div className="mcol">
        <div className="mcol-head">{yInfo && cat ? `${cat.trackNoun}s` : "—"}</div>
        <div className="mcol-body">
          {cat && tracks.map((t) => (
            <ColItem key={t.id} node={t} hue={cat.hue} title={t.title} lvlText={t.span} metaCat={cat} ops={ops}
              active={selT === t.id} onClick={() => { setSelT(t.id); setSelW(null); }} />
          ))}
          {yInfo && tracks.length === 0 && <div className="mcol-empty">Nothing yet</div>}
        </div>
      </div>
      <div className="mcol wide">
        <div className="mcol-head">{tInfo ? "Weekly chunks" : "—"}</div>
        <div className="mcol-body">
          {cat && weeks.map((w) => {
            const open = selW === w.id;
            return (
              <div key={w.id} className={`wweek ${open ? "open" : ""}`}>
                <div className="wweek-head" onClick={() => setSelW(open ? null : w.id)} role="button" tabIndex={0}>
                  <Disclosure open={open} />
                  <span className="wweek-range mono">{w.range}</span>
                  <Editable className="wweek-title" value={w.title} onChange={(v) => ops.edit(w.id, v)} />
                  <span className="trow-spacer" />
                  <ProgressBar value={weekProgress(w)} hue={cat.hue} width={72} />
                  <DeleteButton label="week" confirm={confirmMessage(w.title, (w.subtasks || []).length, cat.leafNoun)} onDelete={() => ops.remove(w.id)} />
                </div>
                {open && <div className="wweek-body"><SubtaskList week={w} cat={cat} ops={ops} /></div>}
              </div>
            );
          })}
          {tInfo && weeks.length === 0 && <div className="mcol-empty">No weeks scheduled</div>}
          {!tInfo && <div className="mcol-empty">Select a {cat ? cat.trackNoun.toLowerCase() : "track"}</div>}
        </div>
      </div>
    </div>
  );
}
