// Express server. In dev it runs on :5174 and Vite proxies /api to it. In
// production (NODE_ENV=production) the same process also serves the built dist/.
import express from "express";
import path from "node:path";
import type { HabitCompletions, Store } from "../src/types/model";
import { isPlainObject, readStore, resetStore, writeStore } from "./store";

const app = express();
app.use(express.json({ limit: "8mb" }));

app.get("/api/goals", async (_req, res) => {
  try {
    res.json(await readStore());
  } catch {
    res.status(500).json({ error: "read_failed" });
  }
});

app.put("/api/goals", async (req, res) => {
  const body = req.body as Partial<Store>;
  if (!body || !Array.isArray(body.categories) || body.categories.length === 0) {
    res.status(400).json({ error: "invalid_payload" });
    return;
  }
  try {
    await writeStore({
      year: body.year ?? 2026,
      categories: body.categories,
      activity: Array.isArray(body.activity) ? body.activity : [],
      habits: Array.isArray(body.habits) ? body.habits : [],
      habitCompletions: isPlainObject(body.habitCompletions) ? (body.habitCompletions as HabitCompletions) : {},
    });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "write_failed" });
  }
});

app.post("/api/goals/reset", async (_req, res) => {
  try {
    res.json(await resetStore());
  } catch {
    res.status(500).json({ error: "reset_failed" });
  }
});

// Production: serve the built SPA and fall back to index.html for client routes.
if (process.env.NODE_ENV === "production") {
  const dist = path.resolve(process.cwd(), "dist");
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

const PORT = Number(process.env.PORT ?? 5174);
app.listen(PORT, () => {
  console.log(`Strata server listening on http://localhost:${PORT}`);
});
