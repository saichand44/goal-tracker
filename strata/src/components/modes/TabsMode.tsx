// Goals screen — tabs + breadcrumbs. Year goals → book/project breakdown →
// book detail; plus the Quarter, Month and Week calendar lenses.
import { useMemo, useState, type ReactNode } from "react";
import type { ActivityEvent, Category, Ops, Track, YearGoal } from "../../types/model";
import { buildIndex } from "../../lib/tree";
import { CURRENT_WEEK, CURRENT_YEAR, LEVEL_LABEL } from "../../lib/calendar";
import { CURRENT_PERIOD, periodOfKey } from "../../lib/periods";
import { AddRow } from "../ui";
import { QuarterLens } from "./QuarterLens";
import { CatHeader, GoalCard, GoalGroupHeader, MonthLens, TrackDetail, WeekHome, type TrackInfo } from "./pieces";

type Level = "year" | "quarter" | "month" | "week";
interface Crumb {
  label: string;
  onClick?: () => void;
}

interface TabsModeProps {
  cats: Category[];
  ops: Ops;
  catFilter: string;
  activity: ActivityEvent[];
  initialGoalId: string | null; // year goal to open on mount; null opens the Year overview
}

export function TabsMode({ cats, ops, catFilter, activity, initialGoalId }: TabsModeProps) {
  const [level, setLevel] = useState<Level>("year");
  const [focus, setFocus] = useState<string | null>(initialGoalId); // a year-goal id OR a track id
  const [monthSel, setMonthSel] = useState<string>(CURRENT_PERIOD.month.key);
  const [quarterSel, setQuarterSel] = useState<string>(CURRENT_PERIOD.quarter.key);
  const idx = useMemo(() => buildIndex(cats), [cats]);
  const fcats = catFilter === "all" ? cats : cats.filter((c) => c.id === catFilter);
  const fInfo = focus ? idx[focus] : null;

  const crumbs: Crumb[] = [{ label: String(CURRENT_YEAR), onClick: () => { setLevel("year"); setFocus(null); } }];
  if (level === "year" && fInfo) {
    if (fInfo.node.level === "year") crumbs.push({ label: fInfo.node.title });
    if (fInfo.node.level === "track") {
      crumbs.push({ label: fInfo.year!.title, onClick: () => setFocus(fInfo.year!.id) });
      crumbs.push({ label: fInfo.node.title });
    }
  } else if (level === "quarter") crumbs.push({ label: periodOfKey(quarterSel)?.label ?? quarterSel });
  else if (level === "month") crumbs.push({ label: periodOfKey(monthSel)?.label ?? monthSel });
  else if (level === "week") crumbs.push({ label: "This week · " + CURRENT_WEEK.replace(/^\d{4}-/, "") });

  const openGoal = (y: YearGoal) => { setFocus(y.id); setLevel("year"); };
  const openTrack = (t: Track) => { setFocus(t.id); setLevel("year"); };

  let body: ReactNode;
  if (level === "year") {
    if (!fInfo) {
      body = (
        <>
          {fcats.map((cat) => (
            <section className="cat-block" key={cat.id}>
              <CatHeader cat={cat} activity={activity} ops={ops} />
              <div className="card-grid">
                {cat.goals.map((y) => (
                  <GoalCard key={y.id} node={y} cat={cat} ops={ops} onOpen={() => openGoal(y)}
                    actionLabel={`View ${cat.trackNoun.toLowerCase()}s →`} pace />
                ))}
                <AddRow label="Add yearly goal" hue={cat.hue} onAdd={(title) => ops.addGoal(cat.id, title)} />
              </div>
            </section>
          ))}
          {catFilter === "all" && <div className="cat-add"><AddRow label="Add category" onAdd={(name) => ops.addCategory(name)} /></div>}
        </>
      );
    } else if (fInfo.node.level === "year") {
      const y = fInfo.node;
      const cat = fInfo.cat;
      body = (
        <div className="cat-block">
          <GoalGroupHeader cat={cat} goal={y} ops={ops} />
          <div className="card-grid">
            {(y.tracks || []).map((t) => (
              <GoalCard key={t.id} node={t} cat={cat} ops={ops} onOpen={() => openTrack(t)}
                actionLabel="Open →" badge={t.span} note={t.note} />
            ))}
            <AddRow label={`Add ${cat.trackNoun.toLowerCase()}`} hue={cat.hue} onAdd={(title) => ops.addTrack(y.id, title)} />
          </div>
        </div>
      );
    } else if (fInfo.node.level === "track") {
      const info: TrackInfo = { node: fInfo.node, cat: fInfo.cat, year: fInfo.year! };
      body = <TrackDetail info={info} ops={ops} />;
    }
  } else if (level === "quarter") {
    body = <QuarterLens fcats={fcats} ops={ops} quarterKey={quarterSel} setQuarterKey={setQuarterSel} />;
  } else if (level === "month") {
    body = <MonthLens fcats={fcats} ops={ops} onOpenTrack={openTrack} month={monthSel} setMonth={setMonthSel} />;
  } else {
    body = <WeekHome fcats={fcats} ops={ops} />;
  }

  return (
    <div>
      <div className="tabbar">
        {(["year", "quarter", "month", "week"] as Level[]).map((lv) => (
          <button key={lv} className={`tab ${level === lv ? "active" : ""}`}
            onClick={() => { setLevel(lv); if (lv === "year") setFocus(null); }}>
            {LEVEL_LABEL[lv]}
          </button>
        ))}
        <div className="tab-spacer" />
        <nav className="crumbs">
          {crumbs.map((c, i) => (
            <span key={i} className="crumb-wrap">
              {i > 0 && <span className="crumb-sep">›</span>}
              {c.onClick ? <button className="crumb" onClick={c.onClick}>{c.label}</button> : <span className="crumb cur">{c.label}</span>}
            </span>
          ))}
        </nav>
      </div>
      {body}
    </div>
  );
}
