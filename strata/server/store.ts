// File-backed store for the goal data. Reads/writes data/goals.json with an
// atomic write (temp file + rename) and a single-writer queue so overlapping
// saves never interleave or corrupt the live file. Seeds on first read.
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Store } from "../src/types/model";
import { makeSeed } from "./seed";

const DATA_DIR = process.env.DATA_DIR || path.resolve(process.cwd(), "data");
const GOALS_PATH = path.join(DATA_DIR, "goals.json");
const TMP_PATH = `${GOALS_PATH}.tmp`;

// Serializes writes: each writeStore chains onto the previous one so two
// rename()s can never race.
let writeQueue: Promise<void> = Promise.resolve();

async function atomicWrite(data: Store): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(TMP_PATH, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(TMP_PATH, GOALS_PATH);
}

export function writeStore(data: Store): Promise<void> {
  const next = writeQueue.then(() => atomicWrite(data));
  // Keep the queue alive even if one write rejects; surface the error to the caller.
  writeQueue = next.catch(() => undefined);
  return next;
}

export async function readStore(): Promise<Store> {
  try {
    const raw = await fs.readFile(GOALS_PATH, "utf8");
    const store = JSON.parse(raw) as Store;
    if (!Array.isArray(store.activity)) store.activity = []; // tolerate pre-activity files
    if (!Array.isArray(store.habits)) store.habits = []; // tolerate pre-habit files
    if (!isPlainObject(store.habitCompletions)) store.habitCompletions = {};
    return store;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      // First run (or an empty mounted volume): seed the file and return it.
      const seed = makeSeed();
      await writeStore(seed);
      return seed;
    }
    throw error;
  }
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function resetStore(): Promise<Store> {
  const seed = makeSeed();
  await writeStore(seed);
  return seed;
}
