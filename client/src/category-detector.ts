import type { Category } from "./lib/types";

export interface CategoryContext {
  isIdle: boolean;
  isHidden: boolean;
  title: string;
  hostname: string;
}

function includesAny(haystack: string, needles: string[]) {
  const s = haystack.toLowerCase();
  return needles.some((n) => s.includes(n));
}

export function detectCategory(ctx: CategoryContext): Category {
  if (ctx.isIdle) return "idle";
  if (ctx.isHidden) return "web";

  const title = ctx.title.toLowerCase();
  const host = ctx.hostname.toLowerCase();

  const comm = ["mail", "gmail", "outlook", "discord", "slack", "teams"];
  if (includesAny(title, comm) || includesAny(host, comm)) return "communication";

  const coding = ["localhost", "github", "gitlab", "vscode", "codespaces", "stackblitz"];
  if (includesAny(title, coding) || includesAny(host, coding)) return "coding";

  return "web";
}

