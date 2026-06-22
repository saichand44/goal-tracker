// Root App — state, the ops mutation set, file-backed persistence, top bar, and
// the tweaks panel. Goal data loads from / saves to the server JSON file via
// lib/api (replacing the prototype's localStorage).
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ActivityEvent, Category, Ops } from "./types/model";
import { bumpUidCounter, clone, computeDefaultExpanded, findSubtask, removeById, uid, walk } from "./lib/tree";
import { todayISO } from "./lib/activity";
import { CURRENT_MONTH, CURRENT_WEEK, CURRENT_YEAR, weekMeta } from "./lib/calendar";
import { yearProgress } from "./lib/progress";
import { loadGoals, resetGoals, saveGoals } from "./lib/api";
import { TabsMode } from "./components/modes/TabsMode";
import { TreeMode } from "./components/modes/TreeMode";
import { ColumnsMode } from "./components/modes/ColumnsMode";
import { TweakButton, TweakColor, TweakRadio, TweakSection, TweakToggle, TweaksPanel, useTweaks } from "./components/tweaks";

const ACCENTS: Record<string, string> = {
  "Slate blue": "oklch(0.55 0.085 255)",
  "Indigo": "oklch(0.55 0.1 280)",
  "Teal": "oklch(0.56 0.07 195)",
  "Plum": "oklch(0.55 0.08 330)",
};

// OKLCH hues auto-assigned to new categories (built-ins use 255 / 185).
const CATEGORY_HUES = [255, 185, 40, 300, 150, 95, 220, 330, 25, 200];

const TWEAK_DEFAULTS = {
  mode: "tabs",
  accent: "Slate blue",
  density: "regular",
  showMomentum: true,
  monoCats: false,
};

const SAVE_DEBOUNCE_MS = 400;
type LoadStatus = "loading" | "ready" | "error";
type SaveStatus = "idle" | "saving" | "error";

export function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS, "strata-tweaks");
  const [cats, setCats] = useState<Category[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [tweaksOpen, setTweaksOpen] = useState(false);

  const catsRef = useRef<Category[]>(cats);
  catsRef.current = cats;
  const activityRef = useRef<ActivityEvent[]>(activity);
  activityRef.current = activity;
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const skipNextSave = useRef(true); // don't save the data we just loaded

  // Load goals from the file-backed API on mount.
  const load = () => {
    setStatus("loading");
    loadGoals()
      .then(({ categories, activity: loadedActivity }) => {
        bumpUidCounter(categories);
        skipNextSave.current = true;
        setCats(categories);
        setActivity(loadedActivity);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  };
  useEffect(load, []);

  // Save on every change, debounced; never fires for the initial loaded state.
  useEffect(() => {
    if (status !== "ready") return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    setSaveStatus("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveGoals(catsRef.current, activityRef.current)
        .then(() => setSaveStatus("idle"))
        .catch(() => setSaveStatus("error"));
    }, SAVE_DEBOUNCE_MS);
  }, [cats, activity, status]);

  // Flush a pending save if the tab is closing.
  useEffect(() => {
    const flush = () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveGoals(catsRef.current, activityRef.current).catch(() => undefined);
      }
    };
    window.addEventListener("beforeunload", flush);
    return () => window.removeEventListener("beforeunload", flush);
  }, []);

  const ops: Ops = {
    toggle: (sid) => {
      const found = findSubtask(catsRef.current, sid);
      setCats((c) => { const n = clone(c); walk(n, (node) => { if (node.id === sid && "done" in node) node.done = !node.done; }); return n; });
      if (!found) return;
      const today = todayISO();
      if (!found.done) {
        // becoming done — record a completion for this category
        setActivity((a) => [...a, { date: today, categoryId: found.cat.id }]);
      } else {
        // un-checking a same-day completion — drop one matching event
        setActivity((a) => {
          for (let i = a.length - 1; i >= 0; i--) {
            if (a[i].categoryId === found.cat.id && a[i].date === today) return [...a.slice(0, i), ...a.slice(i + 1)];
          }
          return a;
        });
      }
    },
    edit: (id, title) => setCats((c) => { const n = clone(c); walk(n, (node) => { if (node.id === id && "title" in node) node.title = title; }); return n; }),
    addSubtask: (wid, title) => setCats((c) => { const n = clone(c); walk(n, (node) => { if (node.id === wid && "subtasks" in node) node.subtasks.push({ id: uid("t"), title, done: false }); }); return n; }),
    addWeek: (tid, title) => setCats((c) => { const n = clone(c); const m = weekMeta(CURRENT_WEEK)!; walk(n, (node) => { if (node.id === tid && "weeks" in node) node.weeks.push({ id: uid("w"), title, level: "week", iso: m.iso, month: m.month, range: m.range, subtasks: [] }); }); return n; }),
    addTrack: (yid, title) => setCats((c) => { const n = clone(c); walk(n, (node) => { if (node.id === yid && "tracks" in node) node.tracks.push({ id: uid("k"), level: "track", title, span: CURRENT_MONTH.slice(0, 3), note: "", weeks: [] }); }); return n; }),
    addGoal: (catId, title) => setCats((c) => { const n = clone(c); const cat = n.find((x) => x.id === catId); if (cat) cat.goals.push({ id: uid("y"), level: "year", title, note: "", tracks: [] }); return n; }),
    addCategory: (name) => setCats((c) => [...clone(c), { id: uid("cat"), name, hue: CATEGORY_HUES[c.length % CATEGORY_HUES.length], trackNoun: "Track", leafNoun: "task", goals: [] }]),
    renameCategory: (id, name) => setCats((c) => { const n = clone(c); const cat = n.find((x) => x.id === id); if (cat) cat.name = name; return n; }),
    rescheduleWeek: (wid, iso) => setCats((c) => { const n = clone(c); const m = weekMeta(iso); if (!m) return c; walk(n, (node) => { if (node.id === wid && "iso" in node) { node.iso = m.iso; node.month = m.month; node.range = m.range; } }); return n; }),
    remove: (id) => setCats((c) => { const n = clone(c); removeById(n, id); return n; }),
    resetAll: () => {
      resetGoals()
        .then(({ categories, activity: seedActivity }) => { bumpUidCounter(categories); skipNextSave.current = true; setCats(categories); setActivity(seedActivity); })
        .catch(() => setSaveStatus("error"));
    },
  };

  const accentName = String(t.accent);
  const accentVal = ACCENTS[accentName] || ACCENTS["Slate blue"];

  useEffect(() => {
    document.documentElement.style.setProperty("--accent", accentVal);
  }, [accentVal]);

  // If the filtered category gets deleted, fall back to "All".
  useEffect(() => {
    if (catFilter !== "all" && !cats.some((c) => c.id === catFilter)) setCatFilter("all");
  }, [cats, catFilter]);

  const overall = cats.length
    ? cats.flatMap((c) => c.goals.map(yearProgress)).reduce((a, b, _, arr) => a + b / arr.length, 0)
    : 0;

  const defaultExpanded = useMemo(() => computeDefaultExpanded(cats), [cats]);

  let modeEl: ReactNode;
  if (t.mode === "tree") modeEl = <TreeMode cats={cats} ops={ops} catFilter={catFilter} activity={activity} defaultExpanded={defaultExpanded} />;
  else if (t.mode === "columns") modeEl = <ColumnsMode cats={cats} ops={ops} catFilter={catFilter} />;
  else modeEl = <TabsMode cats={cats} ops={ops} catFilter={catFilter} activity={activity} />;

  return (
    <div className="app" data-density={String(t.density)} data-momentum={t.showMomentum ? "on" : "off"} data-mono={t.monoCats ? "on" : "off"} style={{ ["--accent" as string]: accentVal }}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark"><span className="brand-ring" style={{ ["--p" as string]: `${Math.round(overall * 100)}%` }} /></span>
          <div className="brand-txt">
            <span className="brand-name">Strata</span>
            <span className="brand-sub">Goals · {CURRENT_YEAR}</span>
          </div>
        </div>

        <div className="topbar-overall">
          <span className="overall-num">{Math.round(overall * 100)}<span className="overall-pct">%</span></span>
          <span className="overall-lbl">year complete</span>
        </div>

        <div className="topbar-ctrls">
          {saveStatus === "error" && <span className="save-chip">unsaved — retrying</span>}
          <div className="seg seg-cat">
            <button className={`seg-btn ${catFilter === "all" ? "on" : ""}`} onClick={() => setCatFilter("all")}>All</button>
            {cats.map((c) => (
              <button key={c.id} className={`seg-btn ${catFilter === c.id ? "on" : ""}`} onClick={() => setCatFilter(c.id)}>{c.name}</button>
            ))}
          </div>
          <div className="seg seg-view">
            {[["tabs", "Tabs"], ["tree", "Tree"], ["columns", "Columns"]].map(([id, lbl]) => (
              <button key={id} className={`seg-btn ${t.mode === id ? "on" : ""}`} onClick={() => setTweak("mode", id)} title={`${lbl} navigation`}>{lbl}</button>
            ))}
          </div>
          <button className={`gear-btn ${tweaksOpen ? "on" : ""}`} onClick={() => setTweaksOpen((o) => !o)} aria-label="Tweaks" title="Tweaks">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
        </div>
      </header>

      <main className="canvas">
        {status === "loading" && <div className="app-state">Loading your goals…</div>}
        {status === "error" && (
          <div className="app-state app-state-err">
            <div>Can't reach the server. Make sure it's running.</div>
            <button onClick={load}>Retry</button>
          </div>
        )}
        {status === "ready" && modeEl}
      </main>

      <TweaksPanel open={tweaksOpen} onClose={() => setTweaksOpen(false)}>
        <TweakSection label="Navigation" />
        <TweakRadio label="Cascade style" value={String(t.mode)} options={["tabs", "tree", "columns"]} onChange={(v) => setTweak("mode", v)} />
        <TweakSection label="Appearance" />
        <TweakColor label="Accent" value={accentVal} options={Object.values(ACCENTS)}
          onChange={(v) => { const k = Object.keys(ACCENTS).find((kk) => ACCENTS[kk] === v) || "Slate blue"; setTweak("accent", k); }} />
        <TweakRadio label="Density" value={String(t.density)} options={["compact", "regular", "comfy"]} onChange={(v) => setTweak("density", v)} />
        <TweakToggle label="Streaks & momentum" value={Boolean(t.showMomentum)} onChange={(v) => setTweak("showMomentum", v)} />
        <TweakToggle label="Mono categories" value={Boolean(t.monoCats)} onChange={(v) => setTweak("monoCats", v)} />
        <TweakSection label="Data" />
        <TweakButton label="Reset to sample data" onClick={ops.resetAll} />
      </TweaksPanel>
    </div>
  );
}
