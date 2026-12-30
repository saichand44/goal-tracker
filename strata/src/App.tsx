// Root App — state, the ops mutation set, file-backed persistence, the nav, the
// two screens (home and goals), and the tweaks panel. Goal data loads from /
// saves to the server JSON file via lib/api (replacing the prototype's
// localStorage).
import { useEffect, useRef, useState } from "react";
import type { ActivityEvent, Category, Habit, HabitCompletions, Ops, Screen, YearGoal } from "./types/model";
import { buildIndex, bumpUidCounter, clone, findSubtask, removeById, uid, walk } from "./lib/tree";
import { todayISO } from "./lib/activity";
import { CURRENT_MONTH, CURRENT_YEAR, TODAY } from "./lib/calendar";
import { chunkSchedule, periodOfKey } from "./lib/periods";
import { withMeasureLogged } from "./lib/measure";
import { withQuickTask } from "./lib/quickAdd";
import { withAllHabitsCompletedOn, withHabitCompletionToggled, withoutHabit } from "./lib/habits";
import { loadGoals, resetGoals, saveGoals, type GoalsPayload } from "./lib/api";
import { HomeScreen } from "./components/home/HomeScreen";
import { TabsMode } from "./components/modes/TabsMode";
import { TweakButton, TweakRadio, TweakSection, TweakToggle, TweaksPanel, useTweaks } from "./components/tweaks";

// OKLCH hues auto-assigned to new categories (built-ins use 255 / 185).
const CATEGORY_HUES = [255, 185, 40, 300, 150, 95, 220, 330, 25, 200];

const TWEAK_DEFAULTS = {
  density: "regular",
  showMomentum: true,
};

const SAVE_DEBOUNCE_MS = 400;
type LoadStatus = "loading" | "ready" | "error";
type SaveStatus = "idle" | "saving" | "error";

export function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS, "strata-tweaks");
  const [cats, setCats] = useState<Category[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitCompletions, setHabitCompletions] = useState<HabitCompletions>({});
  const [screen, setScreen] = useState<Screen>("home");
  const [openedGoalId, setOpenedGoalId] = useState<string | null>(null);
  const [goalsScreenVisit, setGoalsScreenVisit] = useState(0); // remounts TabsMode on each visit
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [tweaksOpen, setTweaksOpen] = useState(false);

  const catsRef = useRef<Category[]>(cats);
  catsRef.current = cats;
  const activityRef = useRef<ActivityEvent[]>(activity);
  activityRef.current = activity;
  const habitsRef = useRef<Habit[]>(habits);
  habitsRef.current = habits;
  const habitCompletionsRef = useRef<HabitCompletions>(habitCompletions);
  habitCompletionsRef.current = habitCompletions;
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const skipNextSave = useRef(true); // don't save the data we just loaded

  const applyLoadedPayload = (payload: GoalsPayload) => {
    bumpUidCounter(payload.categories, payload.habits);
    skipNextSave.current = true;
    setCats(payload.categories);
    setActivity(payload.activity);
    setHabits(payload.habits);
    setHabitCompletions(payload.habitCompletions);
  };
  const currentPayload = (): GoalsPayload => ({
    categories: catsRef.current,
    activity: activityRef.current,
    habits: habitsRef.current,
    habitCompletions: habitCompletionsRef.current,
  });

  // Load goals from the file-backed API on mount.
  const load = () => {
    setStatus("loading");
    loadGoals()
      .then((payload) => {
        applyLoadedPayload(payload);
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
      saveGoals(currentPayload())
        .then(() => setSaveStatus("idle"))
        .catch(() => setSaveStatus("error"));
    }, SAVE_DEBOUNCE_MS);
  }, [cats, activity, habits, habitCompletions, status]);

  // Flush a pending save if the tab is closing.
  useEffect(() => {
    const flush = () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveGoals(currentPayload()).catch(() => undefined);
      }
    };
    window.addEventListener("beforeunload", flush);
    return () => window.removeEventListener("beforeunload", flush);
  }, []);

  const updateGoal = (goalId: string, update: (goal: YearGoal) => void) =>
    setCats((c) => { const n = clone(c); walk(n, (node) => { if (node.id === goalId && "tracks" in node) update(node); }); return n; });

  // Keeps the activity log in step with a tick: a completion adds today's
  // event for the category, un-checking drops one matching same-day event.
  const recordCompletionChange = (categoryId: string, wasDone: boolean) => {
    const today = todayISO();
    if (!wasDone) {
      setActivity((a) => [...a, { date: today, categoryId }]);
      return;
    }
    setActivity((a) => {
      for (let i = a.length - 1; i >= 0; i--) {
        if (a[i].categoryId === categoryId && a[i].date === today) return [...a.slice(0, i), ...a.slice(i + 1)];
      }
      return a;
    });
  };

  const ops: Ops = {
    toggle: (sid) => {
      const found = findSubtask(catsRef.current, sid);
      setCats((c) => { const n = clone(c); walk(n, (node) => { if (node.id === sid && "done" in node) node.done = !node.done; }); return n; });
      if (found) recordCompletionChange(found.cat.id, found.done);
    },
    toggleChunkDone: (chunkId) => {
      const found = buildIndex(catsRef.current)[chunkId];
      if (!found || found.node.level !== "week") return;
      setCats((c) => { const n = clone(c); walk(n, (node) => { if (node.id === chunkId && "iso" in node) node.done = !node.done; }); return n; });
      recordCompletionChange(found.cat.id, Boolean(found.node.done));
    },
    edit: (id, title) => setCats((c) => { const n = clone(c); walk(n, (node) => { if (node.id === id && "title" in node) node.title = title; }); return n; }),
    addSubtask: (wid, title) => {
      // a chunk ticked as a whole stops being done once it gets a sub-task
      const found = buildIndex(catsRef.current)[wid];
      if (found && found.node.level === "week" && found.node.done) recordCompletionChange(found.cat.id, true);
      setCats((c) => { const n = clone(c); walk(n, (node) => { if (node.id === wid && "subtasks" in node) { delete node.done; node.subtasks.push({ id: uid("t"), title, done: false }); } }); return n; });
    },
    quickAddTask: (goalId, trackId, title, periodKind) => setCats((c) => withQuickTask(c, goalId, trackId, title, periodKind)),
    addChunk: (trackId, title, periodKey) => setCats((c) => { const period = periodOfKey(periodKey); if (!period) return c; const n = clone(c); walk(n, (node) => { if (node.id === trackId && "weeks" in node) node.weeks.push({ id: uid("w"), title, level: "week", ...chunkSchedule(period), subtasks: [] }); }); return n; }),
    addTrack: (yid, title) => setCats((c) => { const n = clone(c); walk(n, (node) => { if (node.id === yid && "tracks" in node) node.tracks.push({ id: uid("k"), level: "track", title, span: CURRENT_MONTH.slice(0, 3), note: "", weeks: [] }); }); return n; }),
    addGoal: (catId, title) => setCats((c) => { const n = clone(c); const cat = n.find((x) => x.id === catId); if (cat) cat.goals.push({ id: uid("y"), level: "year", title, note: "", tracks: [] }); return n; }),
    setGoalMeasure: (goalId, target) => updateGoal(goalId, (goal) => { goal.measure = { ...target, entries: goal.measure?.entries ?? [] }; }),
    clearGoalMeasure: (goalId) => updateGoal(goalId, (goal) => { delete goal.measure; }),
    logGoalMeasure: (goalId, value) => updateGoal(goalId, (goal) => { if (goal.measure) goal.measure = withMeasureLogged(goal.measure, todayISO(), value); }),
    addCategory: (name) => setCats((c) => [...clone(c), { id: uid("cat"), name, hue: CATEGORY_HUES[c.length % CATEGORY_HUES.length], trackNoun: "Track", leafNoun: "task", goals: [] }]),
    renameCategory: (id, name) => setCats((c) => { const n = clone(c); const cat = n.find((x) => x.id === id); if (cat) cat.name = name; return n; }),
    rescheduleChunk: (chunkId, periodKey) => setCats((c) => { const period = periodOfKey(periodKey); if (!period) return c; const n = clone(c); walk(n, (node) => { if (node.id === chunkId && "iso" in node) Object.assign(node, chunkSchedule(period)); }); return n; }),
    remove: (id) => setCats((c) => { const n = clone(c); removeById(n, id); return n; }),
    addHabit: (title) => setHabits((h) => [...h, { id: uid("h"), title }]),
    renameHabit: (habitId, title) => setHabits((h) => h.map((habit) => (habit.id === habitId ? { ...habit, title } : habit))),
    removeHabit: (habitId) => {
      setHabits((h) => h.filter((habit) => habit.id !== habitId));
      setHabitCompletions((completions) => withoutHabit(completions, habitId));
    },
    toggleHabitCompletion: (habitId, isoDate) => setHabitCompletions((completions) => withHabitCompletionToggled(completions, habitId, isoDate)),
    completeAllHabitsOn: (isoDate) => setHabitCompletions((completions) => withAllHabitsCompletedOn(completions, habitsRef.current, isoDate)),
    resetAll: () => {
      resetGoals()
        .then(applyLoadedPayload)
        .catch(() => setSaveStatus("error"));
    },
  };

  // If the filtered category gets deleted, fall back to "All".
  useEffect(() => {
    if (catFilter !== "all" && !cats.some((c) => c.id === catFilter)) setCatFilter("all");
  }, [cats, catFilter]);

  const goHome = () => setScreen("home");
  const openGoals = (goalId: string | null) => {
    setOpenedGoalId(goalId);
    setGoalsScreenVisit((visit) => visit + 1);
    setScreen("goals");
  };


  return (
    <div className="app" data-density={String(t.density)} data-momentum={t.showMomentum ? "on" : "off"}>
      <header className="nav">
        <button className="nav-brand" onClick={goHome}>strata.</button>
        <div className="nav-end">
          {saveStatus === "error" && <span className="save-chip">unsaved — retrying</span>}
          <span className="nav-date">{TODAY}, {CURRENT_YEAR}</span>
          <nav className="nav-links">
            <button className={`nav-link ${screen === "home" ? "on" : ""}`} onClick={goHome}>Habits</button>
            <button className={`nav-link ${screen === "goals" ? "on" : ""}`} onClick={() => openGoals(null)}>Goals</button>
          </nav>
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
        {status === "ready" && screen === "home" && (
          <HomeScreen categories={cats} habits={habits} habitCompletions={habitCompletions} ops={ops}
            onOpenGoal={openGoals} onOpenGoals={() => openGoals(null)} />
        )}
        {status === "ready" && screen === "goals" && (
          <>
            <div className="goals-toolbar">
              <div className="seg seg-cat">
                <button className={`seg-btn ${catFilter === "all" ? "on" : ""}`} onClick={() => setCatFilter("all")}>All</button>
                {cats.map((c) => (
                  <button key={c.id} className={`seg-btn ${catFilter === c.id ? "on" : ""}`} onClick={() => setCatFilter(c.id)}>{c.name}</button>
                ))}
              </div>
            </div>
            <TabsMode key={goalsScreenVisit} cats={cats} ops={ops} catFilter={catFilter} activity={activity} initialGoalId={openedGoalId} />
          </>
        )}
      </main>

      <TweaksPanel open={tweaksOpen} onClose={() => setTweaksOpen(false)}>
        <TweakSection label="Appearance" />
        <TweakRadio label="Density" value={String(t.density)} options={["compact", "regular", "comfy"]} onChange={(v) => setTweak("density", v)} />
        <TweakToggle label="Streaks & momentum" value={Boolean(t.showMomentum)} onChange={(v) => setTweak("showMomentum", v)} />
        <TweakSection label="Data" />
        <TweakButton label="Reset to sample data" onClick={ops.resetAll} />
      </TweaksPanel>
    </div>
  );
}
