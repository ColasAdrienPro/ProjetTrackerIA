import type { IntervalPayload } from "./lib/types";

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function sendInterval(payload: IntervalPayload): Promise<void> {
  let attempt = 0;
  // very small v1 retry (memory-only)
  while (attempt < 3) {
    try {
      const res = await fetch("/api/interval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as unknown;
        const message =
          body && typeof body === "object" && "error" in body
            ? String((body as { error: unknown }).error)
            : `HTTP ${res.status}`;
        throw new Error(message);
      }
      return;
    } catch (e) {
      attempt++;
      if (attempt >= 3) throw e;
      await sleep(250 * 2 ** (attempt - 1));
    }
  }
}

