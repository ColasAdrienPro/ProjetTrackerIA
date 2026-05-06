# DevTrack Pro (v1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implémenter une app Next.js + SQLite qui suit des intervalles (`coding|web|communication|idle`) et expose un dashboard + export CSV.

**Architecture:** Next.js (UI + API routes) dans `client/`, logique serveur et DB dans `server/`. Le client découpe en intervalles et envoie via `POST /api/interval`. Le dashboard consomme `GET /api/report` et `GET /api/export.csv`.

**Tech Stack:** TypeScript, Next.js, Tailwind CSS, SQLite, Chart (Recharts), Node runtime.

---

## File structure (created/modified)

**Create (client):**
- `client/package.json`
- `client/next.config.ts`
- `client/tailwind.config.ts`
- `client/postcss.config.mjs`
- `client/tsconfig.json`
- `client/src/app/layout.tsx`
- `client/src/app/globals.css`
- `client/src/app/page.tsx`
- `client/src/app/tracker/page.tsx`
- `client/src/app/dashboard/page.tsx`
- `client/src/app/api/interval/route.ts`
- `client/src/app/api/report/route.ts`
- `client/src/app/api/export.csv/route.ts`
- `client/src/activity-tracker.ts`
- `client/src/category-detector.ts`
- `client/src/data-sender.ts`
- `client/src/lib/types.ts`
- `client/src/lib/format.ts`
- `client/src/components/ui/*` (petits composants)
- `client/src/components/dashboard/*`

**Create (server):**
- `server/schema.sql`
- `server/db.ts`
- `server/interval-service.ts`
- `server/export-service.ts`

**Create (root):**
- `README.md`

**Tests (optional v1, but recommended):**
- `server/interval-service.test.ts`
- `server/export-service.test.ts`

---

### Task 1: Bootstrap Next.js (client/) + Tailwind

**Files:**
- Create: `client/*` (Next scaffold) + Tailwind config + app router pages

- [ ] **Step 1: Create Next.js app in `client/`**

Run (from repo root):
- `cd client`
- `npm create next-app@latest . -- --ts --eslint --tailwind --app --src-dir --no-import-alias`

Expected: `client/package.json` created and `client/src/app/*` exists.

- [ ] **Step 2: Add baseline pages**

`client/src/app/page.tsx` should link to:
- `/tracker`
- `/dashboard`

Expected: `npm run dev` shows home with two links.

- [ ] **Step 3: Run dev server**

Run:
- `npm run dev`

Expected: server starts and pages load.

---

### Task 2: Define shared types (client) + server-side schema

**Files:**
- Create: `client/src/lib/types.ts`
- Create: `server/schema.sql`

- [ ] **Step 1: Add categories + payload types**

`client/src/lib/types.ts`:

```ts
export type Category = 'coding' | 'web' | 'communication' | 'idle';

export interface IntervalPayload {
  userId: string;
  userAgentId: string;
  startedAt: string; // ISO
  endedAt: string;   // ISO
  category: Category;
}

export type CategoryTotals = Record<Category, number>;

export interface DayTotals extends CategoryTotals {
  date: string; // YYYY-MM-DD
}

export interface ReportResponse {
  today: CategoryTotals;
  week: CategoryTotals;
  last7Days: DayTotals[];
}
```

- [ ] **Step 2: Create SQLite schema**

`server/schema.sql`:

```sql
CREATE TABLE IF NOT EXISTS intervals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       TEXT NOT NULL,
  user_agent_id TEXT NOT NULL,
  started_at    TEXT NOT NULL, -- ISO string
  ended_at      TEXT NOT NULL, -- ISO string
  category      TEXT NOT NULL CHECK (category IN ('coding','web','communication','idle'))
);

CREATE INDEX IF NOT EXISTS idx_intervals_user_id     ON intervals(user_id);
CREATE INDEX IF NOT EXISTS idx_intervals_started_at  ON intervals(started_at);
CREATE INDEX IF NOT EXISTS idx_intervals_category    ON intervals(category);
```

- [ ] **Step 3: Manual check**

Expected: schema matches design doc and `.cursorrules` fields.

---

### Task 3: SQLite DB helper + interval service

**Files:**
- Create: `server/db.ts`
- Create: `server/interval-service.ts`

- [ ] **Step 1: Add DB helper**

`server/db.ts` (using `better-sqlite3`):

```ts
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

let db: Database.Database | null = null;

function getDbPath() {
  const dir = path.join(process.cwd(), '.data');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'devtrack.sqlite');
}

export function getDb() {
  if (!db) {
    db = new Database(getDbPath());
    db.pragma('journal_mode = WAL');
  }
  return db;
}

export function runSchema(schemaSql: string) {
  const database = getDb();
  database.exec(schemaSql);
}
```

- [ ] **Step 2: Implement interval validation + insert + aggregations**

`server/interval-service.ts`:

```ts
import type { Category, CategoryTotals, DayTotals, IntervalPayload, ReportResponse } from '../client/src/lib/types';
import { getDb } from './db';

function emptyTotals(): CategoryTotals {
  return { coding: 0, web: 0, communication: 0, idle: 0 };
}

function isCategory(x: string): x is Category {
  return x === 'coding' || x === 'web' || x === 'communication' || x === 'idle';
}

export function validateInterval(payload: IntervalPayload) {
  const started = new Date(payload.startedAt);
  const ended = new Date(payload.endedAt);
  if (!payload.userId) throw new Error('userId is required');
  if (!payload.userAgentId) throw new Error('userAgentId is required');
  if (!isCategory(payload.category)) throw new Error('invalid category');
  if (Number.isNaN(started.getTime()) || Number.isNaN(ended.getTime())) throw new Error('invalid timestamps');
  if (started.getTime() >= ended.getTime()) throw new Error('startedAt must be < endedAt');
  const durMs = ended.getTime() - started.getTime();
  if (durMs > 24 * 60 * 60 * 1000) throw new Error('interval too large');
}

export function insertInterval(payload: IntervalPayload) {
  validateInterval(payload);
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO intervals (user_id, user_agent_id, started_at, ended_at, category)
    VALUES (@userId, @userAgentId, @startedAt, @endedAt, @category)
  `);
  stmt.run(payload);
}

// Returns totals (seconds) for [fromISO, toISO)
export function getTotalsByCategory(userId: string, fromISO: string, toISO: string): CategoryTotals {
  const db = getDb();
  const rows = db.prepare(`
    SELECT category as category,
           SUM((julianday(ended_at) - julianday(started_at)) * 86400.0) as seconds
    FROM intervals
    WHERE user_id = ? AND started_at >= ? AND started_at < ?
    GROUP BY category
  `).all(userId, fromISO, toISO) as Array<{ category: string; seconds: number | null }>;

  const totals = emptyTotals();
  for (const r of rows) {
    if (isCategory(r.category)) totals[r.category] = Math.round(r.seconds ?? 0);
  }
  return totals;
}

export function getLast7Days(userId: string, toDate: Date): DayTotals[] {
  const db = getDb();
  const end = new Date(Date.UTC(toDate.getUTCFullYear(), toDate.getUTCMonth(), toDate.getUTCDate() + 1));
  const start = new Date(Date.UTC(toDate.getUTCFullYear(), toDate.getUTCMonth(), toDate.getUTCDate() - 6));

  const rows = db.prepare(`
    SELECT substr(started_at, 1, 10) as date,
           category as category,
           SUM((julianday(ended_at) - julianday(started_at)) * 86400.0) as seconds
    FROM intervals
    WHERE user_id = ? AND started_at >= ? AND started_at < ?
    GROUP BY substr(started_at, 1, 10), category
    ORDER BY date ASC
  `).all(userId, start.toISOString(), end.toISOString()) as Array<{ date: string; category: string; seconds: number | null }>;

  const map = new Map<string, DayTotals>();
  function ensure(date: string) {
    let d = map.get(date);
    if (!d) {
      d = { date, ...emptyTotals() };
      map.set(date, d);
    }
    return d;
  }

  for (const r of rows) {
    if (!isCategory(r.category)) continue;
    const d = ensure(r.date);
    d[r.category] = Math.round(r.seconds ?? 0);
  }

  // Fill missing days
  const out: DayTotals[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + i));
    const key = day.toISOString().slice(0, 10);
    out.push(map.get(key) ?? { date: key, ...emptyTotals() });
  }
  return out;
}

export function getReport(userId: string, now = new Date()): ReportResponse {
  const startToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const startTomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));

  // Week = 7 days rolling for v1 (simpler than “calendar week”)
  const startWeek = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6));

  return {
    today: getTotalsByCategory(userId, startToday.toISOString(), startTomorrow.toISOString()),
    week: getTotalsByCategory(userId, startWeek.toISOString(), startTomorrow.toISOString()),
    last7Days: getLast7Days(userId, now),
  };
}
```

- [ ] **Step 3: Install dependency**

Run (from `client/` because Next will host the API runtime):
- `npm i better-sqlite3`

Expected: install succeeds.

---

### Task 4: Export service

**Files:**
- Create: `server/export-service.ts`

- [ ] **Step 1: Implement CSV export**

```ts
import type { Category } from '../client/src/lib/types';
import { getDb } from './db';

function isCategory(x: string): x is Category {
  return x === 'coding' || x === 'web' || x === 'communication' || x === 'idle';
}

export function exportCsv(userId: string): string {
  const db = getDb();
  const rows = db.prepare(`
    SELECT substr(started_at, 1, 10) as date,
           category as category,
           SUM((julianday(ended_at) - julianday(started_at)) * 86400.0) as seconds
    FROM intervals
    WHERE user_id = ?
    GROUP BY substr(started_at, 1, 10), category
    ORDER BY date ASC, category ASC
  `).all(userId) as Array<{ date: string; category: string; seconds: number | null }>;

  const lines = ['date,category,duration_seconds'];
  for (const r of rows) {
    if (!isCategory(r.category)) continue;
    lines.push(`${r.date},${r.category},${Math.round(r.seconds ?? 0)}`);
  }
  return lines.join('\n') + '\n';
}
```

---

### Task 5: Next.js API routes

**Files:**
- Create: `client/src/app/api/interval/route.ts`
- Create: `client/src/app/api/report/route.ts`
- Create: `client/src/app/api/export.csv/route.ts`
- Modify: `server/db.ts` (load schema once)

- [ ] **Step 1: Load schema at runtime**

In `server/db.ts`, read and apply `server/schema.sql` on first DB open (from filesystem).

- [ ] **Step 2: POST /api/interval**

Handler:
- parse JSON as `IntervalPayload`
- call `insertInterval`
- return JSON `{ ok: true }` or `{ ok: false, error }` with status 400

- [ ] **Step 3: GET /api/report**

Handler:
- read `userId` from query (default `dev`)
- call `getReport`
- return JSON

- [ ] **Step 4: GET /api/export.csv**

Handler:
- read `userId` from query (default `dev`)
- `exportCsv(userId)`
- return Response with headers for download

---

### Task 6: Client tracker (activity-tracker + detector + sender)

**Files:**
- Create: `client/src/activity-tracker.ts`
- Create: `client/src/category-detector.ts`
- Create: `client/src/data-sender.ts`
- Create: `client/src/lib/format.ts`
- Modify: `client/src/app/tracker/page.tsx`

- [ ] **Step 1: Category detector**

Implement:
- `getCategory({ isIdle, isHidden, title, hostname }): Category`
- heuristiques simples (design doc)

- [ ] **Step 2: Activity tracker state machine**

State:
- current interval start time + current category
- last activity timestamp
- idle timer (180s)

Events:
- on input -> if currently idle or hidden interval open, close it and open new interval
- on idle timeout -> close current interval and open idle interval
- on visibility hidden -> close current interval and open `web` interval

When closing an interval:
- create `IntervalPayload` with `userId='dev'`, `userAgentId` stable (stored in `localStorage`)
- send via `data-sender`

- [ ] **Step 3: Data sender**

Simple:
- `sendInterval(payload)` does `fetch('/api/interval',{method:'POST', body: JSON.stringify(payload)})`
- retry 3 times with backoff

- [ ] **Step 4: Tracker page UI**

Display:
- status (actif / idle)
- timer session (HH:MM:SS)
- current category label
- indicator when idle detected

---

### Task 7: Dashboard UI + charts + export button

**Files:**
- Modify/Create: `client/src/app/dashboard/page.tsx`
- Create: `client/src/components/dashboard/*`
- Install: `recharts`

- [ ] **Step 1: Install charts**

Run:
- `npm i recharts`

- [ ] **Step 2: Fetch report**

From page/component:
- `fetch('/api/report', { cache: 'no-store' })`
- render KPIs + totals

- [ ] **Step 3: Donut + bar chart**

Map:
- donut: `today` totals
- bar: `last7Days`

- [ ] **Step 4: Export button**

Link to:
- `/api/export.csv`

Expected: download starts and CSV has correct headers.

---

### Task 8: README + run instructions

**Files:**
- Create: `README.md`

- [ ] **Step 1: Document**

Include:
- prereqs (Node)
- install
- run
- routes (`/tracker`, `/dashboard`)
- limitation web-only

---

## Self-review checklist (plan)
- No “TBD/TODO” placeholders.
- Every requirement from PRD has at least one task.
- Category naming consistent (`coding/web/communication/idle`).
- CSV format matches `date,category,duration_seconds`.

