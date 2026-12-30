// Client persistence layer. Replaces the prototype's localStorage with the
// server-side JSON file exposed at /api/goals. The whole store (categories +
// activity log + habits) is a single resource, so loads and saves are one
// round-trip each.
import type { ActivityEvent, Category, Habit, HabitCompletions, Store } from "../types/model";
import { CURRENT_YEAR } from "./calendar";

const YEAR = CURRENT_YEAR;

export interface GoalsPayload {
  categories: Category[];
  activity: ActivityEvent[];
  habits: Habit[];
  habitCompletions: HabitCompletions;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`${init?.method ?? "GET"} ${url} → ${res.status}`);
  return (await res.json()) as T;
}

function toPayload(store: Store): GoalsPayload {
  return {
    categories: store.categories,
    activity: store.activity ?? [],
    habits: store.habits ?? [],
    habitCompletions: store.habitCompletions ?? {},
  };
}

export async function loadGoals(): Promise<GoalsPayload> {
  return toPayload(await request<Store>("/api/goals"));
}

export async function saveGoals(payload: GoalsPayload): Promise<void> {
  await request<{ ok: true }>("/api/goals", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ year: YEAR, ...payload }),
  });
}

export async function resetGoals(): Promise<GoalsPayload> {
  return toPayload(await request<Store>("/api/goals/reset", { method: "POST" }));
}
