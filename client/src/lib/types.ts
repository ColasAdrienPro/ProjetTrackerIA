export type Category = "coding" | "web" | "communication" | "idle";

export interface IntervalPayload {
  userId: string;
  userAgentId: string;
  startedAt: string; // ISO
  endedAt: string; // ISO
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

