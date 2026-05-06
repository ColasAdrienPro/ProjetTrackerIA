import type {
  Category,
  CategoryTotals,
  DayTotals,
  IntervalPayload,
  ReportResponse,
} from "../client/src/lib/types";
import { getDb } from "./db";

function emptyTotals(): CategoryTotals {
  return { coding: 0, web: 0, communication: 0, idle: 0 };
}

function isCategory(x: string): x is Category {
  return x === "coding" || x === "web" || x === "communication" || x === "idle";
}

export function validateInterval(payload: IntervalPayload) {
  const started = new Date(payload.startedAt);
  const ended = new Date(payload.endedAt);

  if (!payload.userId) throw new Error("userId is required");
  if (!payload.userAgentId) throw new Error("userAgentId is required");
  if (!isCategory(payload.category)) throw new Error("invalid category");
  if (Number.isNaN(started.getTime()) || Number.isNaN(ended.getTime()))
    throw new Error("invalid timestamps");
  if (started.getTime() >= ended.getTime())
    throw new Error("startedAt must be < endedAt");

  const durMs = ended.getTime() - started.getTime();
  if (durMs > 24 * 60 * 60 * 1000) throw new Error("interval too large");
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

export function getTotalsByCategory(
  userId: string,
  fromISO: string,
  toISO: string,
): CategoryTotals {
  const db = getDb();
  const rows = db
    .prepare(
      `
    SELECT category as category,
           SUM((julianday(ended_at) - julianday(started_at)) * 86400.0) as seconds
    FROM intervals
    WHERE user_id = ? AND started_at >= ? AND started_at < ?
    GROUP BY category
  `,
    )
    .all(userId, fromISO, toISO) as Array<{
    category: string;
    seconds: number | null;
  }>;

  const totals = emptyTotals();
  for (const r of rows) {
    if (isCategory(r.category)) totals[r.category] = Math.round(r.seconds ?? 0);
  }
  return totals;
}

export function getLast7Days(userId: string, now = new Date()): DayTotals[] {
  const db = getDb();
  const end = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6),
  );

  const rows = db
    .prepare(
      `
    SELECT substr(started_at, 1, 10) as date,
           category as category,
           SUM((julianday(ended_at) - julianday(started_at)) * 86400.0) as seconds
    FROM intervals
    WHERE user_id = ? AND started_at >= ? AND started_at < ?
    GROUP BY substr(started_at, 1, 10), category
    ORDER BY date ASC
  `,
    )
    .all(userId, start.toISOString(), end.toISOString()) as Array<{
    date: string;
    category: string;
    seconds: number | null;
  }>;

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

  const out: DayTotals[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + i),
    );
    const key = day.toISOString().slice(0, 10);
    out.push(map.get(key) ?? { date: key, ...emptyTotals() });
  }
  return out;
}

export function getReport(userId: string, now = new Date()): ReportResponse {
  const startToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const startTomorrow = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );

  const startWeekRolling = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6),
  );

  return {
    today: getTotalsByCategory(userId, startToday.toISOString(), startTomorrow.toISOString()),
    week: getTotalsByCategory(
      userId,
      startWeekRolling.toISOString(),
      startTomorrow.toISOString(),
    ),
    last7Days: getLast7Days(userId, now),
  };
}

