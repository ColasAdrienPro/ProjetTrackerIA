import type { Category } from "../client/src/lib/types";
import { getDb } from "./db";

function isCategory(x: string): x is Category {
  return x === "coding" || x === "web" || x === "communication" || x === "idle";
}

export function exportCsv(userId: string): string {
  const db = getDb();
  const rows = db
    .prepare(
      `
    SELECT substr(started_at, 1, 10) as date,
           category as category,
           SUM((julianday(ended_at) - julianday(started_at)) * 86400.0) as seconds
    FROM intervals
    WHERE user_id = ?
    GROUP BY substr(started_at, 1, 10), category
    ORDER BY date ASC, category ASC
  `,
    )
    .all(userId) as Array<{ date: string; category: string; seconds: number | null }>;

  const lines = ["date,category,duration_seconds"];
  for (const r of rows) {
    if (!isCategory(r.category)) continue;
    lines.push(`${r.date},${r.category},${Math.round(r.seconds ?? 0)}`);
  }
  return lines.join("\n") + "\n";
}

