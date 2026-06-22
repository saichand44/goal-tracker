// MODE B — Expandable tree. Year → book → week → tasks outline.
import { useState, type ReactNode } from "react";
import type { ActivityEvent, Category, LeveledNode, Ops } from "../../types/model";
import { progressOf } from "../../lib/progress";
import { AddRow, DeleteButton, Disclosure, Editable, ProgressBar, confirmMessage } from "../ui";
import { CatHeader, Meta, SubtaskList } from "./pieces";

interface TreeModeProps {
  cats: Category[];
  ops: Ops;
  catFilter: string;
  activity: ActivityEvent[];
  defaultExpanded: string[];
}

export function TreeMode({ cats, ops, catFilter, activity, defaultExpanded }: TreeModeProps) {
  const [exp, setExp] = useState<Set<string>>(() => new Set(defaultExpanded));
  const toggle = (id: string) =>
    setExp((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const fcats = catFilter === "all" ? cats : cats.filter((c) => c.id === catFilter);

  const lvlLabel = (node: LeveledNode, cat: Category) =>
    node.level === "year" ? "Year" : node.level === "track" ? cat.trackNoun : "Week";

  const Row = ({ node, cat, depth, children, hasKids }: { node: LeveledNode; cat: Category; depth: number; children: ReactNode; hasKids: boolean }) => {
    const open = exp.has(node.id);
    const sub = node.level === "track" ? node.span : node.level === "week" ? node.range : null;
    const childCount = node.level === "year" ? node.tracks.length : node.level === "track" ? node.weeks.length : node.subtasks.length;
    const childNoun = node.level === "year" ? cat.trackNoun.toLowerCase() : node.level === "track" ? "week" : cat.leafNoun;
    const delLabel = node.level === "year" ? "goal" : node.level === "track" ? cat.trackNoun.toLowerCase() : "week";
    return (
      <div className={`tnode depth-${depth}`}>
        <div className={`trow lvl-${node.level} ${open ? "open" : ""}`} onClick={() => hasKids && toggle(node.id)}>
          <span className="trow-disc">{hasKids ? <Disclosure open={open} /> : <span className="disc-dot" />}</span>
          <span className="trow-lvl mono" style={{ color: `oklch(0.5 0.06 ${cat.hue})` }}>{lvlLabel(node, cat)}</span>
          {sub && <span className="trow-period mono">{sub}</span>}
          <Editable className="trow-title" value={node.title} onChange={(v) => ops.edit(node.id, v)} />
          <span className="trow-spacer" />
          <Meta node={node} cat={cat} />
          <ProgressBar value={progressOf(node)} hue={cat.hue} width={84} />
          <DeleteButton label={delLabel} confirm={confirmMessage(node.title, childCount, childNoun)} onDelete={() => ops.remove(node.id)} />
        </div>
        {open && <div className="tchildren">{children}</div>}
      </div>
    );
  };

  return (
    <>
      {fcats.map((cat) => (
        <section className="cat-block" key={cat.id}>
          <CatHeader cat={cat} activity={activity} ops={ops} />
          <div className="tree">
            {cat.goals.map((y) => (
              <Row key={y.id} node={y} cat={cat} depth={0} hasKids={(y.tracks || []).length > 0}>
                {(y.tracks || []).map((t) => (
                  <Row key={t.id} node={t} cat={cat} depth={1} hasKids={(t.weeks || []).length > 0}>
                    {[...(t.weeks || [])].sort((a, b) => a.iso.localeCompare(b.iso)).map((w) => (
                      <Row key={w.id} node={w} cat={cat} depth={2} hasKids={true}>
                        <div className="tree-subtasks"><SubtaskList week={w} cat={cat} ops={ops} /></div>
                      </Row>
                    ))}
                    <div className="tree-add"><AddRow label="Schedule a week" hue={cat.hue} onAdd={(title) => ops.addWeek(t.id, title)} /></div>
                  </Row>
                ))}
              </Row>
            ))}
          </div>
        </section>
      ))}
      {catFilter === "all" && <div className="cat-add"><AddRow label="Add category" onAdd={(name) => ops.addCategory(name)} /></div>}
    </>
  );
}
