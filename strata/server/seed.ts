// The sample dataset, ported verbatim from the prototype's data.jsx. Used to
// seed data/goals.json on first run (and to back "Reset to sample data").
// makeSeed() returns a fresh deep clone so callers never share references.
import type { Store, Subtask } from "../src/types/model";

let uidCounter = 0;
const uid = (prefix: string): string => `${prefix}-${++uidCounter}`;
const st = (title: string, done = false): Subtask => ({ id: uid("t"), title, done });

function build(): Store {
  uidCounter = 0;
  return {
    year: 2026,
    activity: [],
    habits: [],
    habitCompletions: {},
    categories: [
      {
        id: "reading",
        name: "Technical Reading",
        hue: 255,
        trackNoun: "Book",
        leafNoun: "chapter",
        goals: [
          {
            id: uid("y"), level: "year", title: "Read 6 systems books this year",
            note: "One deep systems/distributed book at a time — but I jump between two when one gets heavy.",
            tracks: [
              {
                id: uid("k"), level: "track", title: "Designing Data-Intensive Applications",
                span: "May – Jun", note: "Kleppmann · the backbone read.",
                weeks: [
                  {
                    id: uid("w"), level: "week", iso: "2026-W23", month: "June", range: "Jun 1–7",
                    title: "Part II — Replication",
                    subtasks: [st("Ch. 5 — Replication", true), st("Leader/follower notes", true), st("Conflict resolution re-read", true)],
                  },
                  {
                    id: uid("w"), level: "week", iso: "2026-W24", month: "June", range: "Jun 8–14",
                    title: "Part II — Partitioning & Transactions",
                    subtasks: [st("Ch. 6 — Partitioning", true), st("Ch. 7 — Transactions", true), st("Isolation levels", true), st("Summary thread", true)],
                  },
                  {
                    id: uid("w"), level: "week", iso: "2026-W26", month: "June", range: "Jun 22–28",
                    title: "Part III — Derived Data",
                    subtasks: [st("Ch. 10 — Batch processing", false), st("Ch. 11 — Stream processing", false), st("Publish book notes", false)],
                  },
                ],
              },
              {
                id: uid("k"), level: "track", title: "Database Internals",
                span: "Jun – Jul", note: "Petrov · picked it up mid-DDIA.",
                weeks: [
                  {
                    id: uid("w"), level: "week", iso: "2026-W25", month: "June", range: "Jun 15–21",
                    title: "Part I — Storage engines",
                    subtasks: [st("B-Trees", true), st("LSM-Trees", false), st("Compaction strategies", false)],
                  },
                  {
                    id: uid("w"), level: "week", iso: "2026-W28", month: "July", range: "Jul 6–12",
                    title: "Part II — Distributed systems",
                    subtasks: [st("Failure detection", false), st("Consensus & Raft", false)],
                  },
                ],
              },
            ],
          },
          {
            id: uid("y"), level: "year", title: "Finish Crafting Interpreters",
            note: "Work the book end-to-end, building both interpreters.",
            tracks: [
              {
                id: uid("k"), level: "track", title: "A Tree-Walk Interpreter (jlox)",
                span: "May", note: "Nystrom · Part I.",
                weeks: [
                  {
                    id: uid("w"), level: "week", iso: "2026-W20", month: "May", range: "May 11–17",
                    title: "Scanning & Parsing",
                    subtasks: [st("Scanner", true), st("Representing code", true), st("Parsing expressions", true)],
                  },
                  {
                    id: uid("w"), level: "week", iso: "2026-W21", month: "May", range: "May 18–24",
                    title: "Evaluating & Statements",
                    subtasks: [st("Evaluating expressions", true), st("Statements & state", true)],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: "projects",
        name: "Side Projects",
        hue: 185,
        trackNoun: "Project",
        leafNoun: "task",
        goals: [
          {
            id: uid("y"), level: "year", title: "Ship 3 side projects",
            note: "Small, finished, and actually deployed — not perfect.",
            tracks: [
              {
                id: uid("k"), level: "track", title: "tide — a terminal task CLI",
                span: "Jun", note: "Go + SQLite.",
                weeks: [
                  {
                    id: uid("w"), level: "week", iso: "2026-W23", month: "June", range: "Jun 1–7",
                    title: "Core engine & storage",
                    subtasks: [st("CLI arg parsing", true), st("Local SQLite store", true), st("add / list / done", true)],
                  },
                  {
                    id: uid("w"), level: "week", iso: "2026-W24", month: "June", range: "Jun 8–14",
                    title: "TUI & polish",
                    subtasks: [st("Interactive list view", true), st("Keyboard navigation", true), st("Color themes", false)],
                  },
                  {
                    id: uid("w"), level: "week", iso: "2026-W25", month: "June", range: "Jun 15–21",
                    title: "Package & release",
                    subtasks: [st("Write README", true), st("Publish to Homebrew", false), st("Demo GIF", false)],
                  },
                ],
              },
              {
                id: uid("k"), level: "track", title: "Personal site v3",
                span: "Jul", note: "Static, hand-rolled.",
                weeks: [
                  {
                    id: uid("w"), level: "week", iso: "2026-W27", month: "July", range: "Jun 29–Jul 5",
                    title: "Design & content",
                    subtasks: [st("New layout", false), st("Migrate writing", false)],
                  },
                  {
                    id: uid("w"), level: "week", iso: "2026-W28", month: "July", range: "Jul 6–12",
                    title: "Build & deploy",
                    subtasks: [st("Static build pipeline", false), st("Ship to prod", false)],
                  },
                ],
              },
            ],
          },
          {
            id: uid("y"), level: "year", title: "Land 2 open-source PRs",
            note: "Contribute meaningfully to tools I use daily.",
            tracks: [
              {
                id: uid("k"), level: "track", title: "First good-first-issue",
                span: "Jun", note: "A repo I depend on.",
                weeks: [
                  {
                    id: uid("w"), level: "week", iso: "2026-W25", month: "June", range: "Jun 15–21",
                    title: "Pick & scope an issue",
                    subtasks: [st("Triage labeled issues", true), st("Repro locally", false), st("Comment intent", false)],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

export const makeSeed = (): Store => build();
