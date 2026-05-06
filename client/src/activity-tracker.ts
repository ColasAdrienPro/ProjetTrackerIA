import type { Category, IntervalPayload } from "./lib/types";
import { detectCategory } from "./category-detector";
import { sendInterval } from "./data-sender";

const IDLE_MS = 180_000;

function nowIso() {
  return new Date().toISOString();
}

function getUserAgentId(): string {
  const key = "devtrack:userAgentId";
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem(key, id);
  return id;
}

export interface TrackerState {
  status: "active" | "idle";
  category: Category;
  intervalStartedAt: string;
  lastInputAt: string;
  sessionStartedAt: string;
}

export type TrackerListener = (s: TrackerState) => void;

export class ActivityTracker {
  private state: TrackerState;
  private idleTimer: number | null = null;
  private listeners = new Set<TrackerListener>();

  constructor() {
    const iso = nowIso();
    this.state = {
      status: "active",
      category: "web",
      intervalStartedAt: iso,
      lastInputAt: iso,
      sessionStartedAt: iso,
    };
  }

  getState() {
    return this.state;
  }

  subscribe(listener: TrackerListener) {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  start() {
    const onInput = () => this.handleInput();
    window.addEventListener("mousemove", onInput, { passive: true });
    window.addEventListener("mousedown", onInput);
    window.addEventListener("keydown", onInput);
    window.addEventListener("touchstart", onInput, { passive: true });
    document.addEventListener("visibilitychange", () => this.handleVisibility());

    this.recomputeCategoryAndMaybeRotate("startup");
    this.armIdleTimer();

    return () => {
      window.removeEventListener("mousemove", onInput);
      window.removeEventListener("mousedown", onInput);
      window.removeEventListener("keydown", onInput);
      window.removeEventListener("touchstart", onInput);
      if (this.idleTimer) window.clearTimeout(this.idleTimer);
    };
  }

  private emit() {
    for (const l of this.listeners) l(this.state);
  }

  private armIdleTimer() {
    if (this.idleTimer) window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => this.handleIdleTimeout(), IDLE_MS);
  }

  private getContext(isIdle: boolean) {
    return {
      isIdle,
      isHidden: document.hidden,
      title: document.title ?? "",
      hostname: location.hostname ?? "",
    };
  }

  private recomputeCategoryAndMaybeRotate(reason: "startup" | "input" | "visibility") {
    const nextStatus: TrackerState["status"] = document.hidden ? "active" : this.state.status;
    const computed = detectCategory(
      this.getContext(nextStatus === "idle" || document.hidden ? nextStatus === "idle" : false),
    );

    if (computed !== this.state.category) {
      void this.closeIntervalAndOpenNew(computed, reason);
    }
  }

  private handleInput() {
    const iso = nowIso();
    const wasIdle = this.state.status === "idle";

    this.state = { ...this.state, lastInputAt: iso, status: "active" };
    this.emit();

    this.armIdleTimer();
    const nextCategory = detectCategory(this.getContext(false));
    if (wasIdle || nextCategory !== this.state.category) {
      void this.closeIntervalAndOpenNew(nextCategory, "input");
    }
  }

  private handleVisibility() {
    if (document.hidden) {
      // treat “out of tab” as web (v1 approximation)
      void this.closeIntervalAndOpenNew("web", "visibility");
      return;
    }

    // became visible, re-evaluate category
    const nextCategory = detectCategory(this.getContext(this.state.status === "idle"));
    if (nextCategory !== this.state.category) {
      void this.closeIntervalAndOpenNew(nextCategory, "visibility");
    }
  }

  private handleIdleTimeout() {
    const iso = nowIso();
    this.state = { ...this.state, status: "idle", lastInputAt: this.state.lastInputAt };
    this.emit();
    void this.closeIntervalAndOpenNew("idle", "visibility");
    // Stay idle; next input will rotate out.
  }

  private async closeIntervalAndSend(endedAt: string) {
    const payload: IntervalPayload = {
      userId: "dev",
      userAgentId: getUserAgentId(),
      startedAt: this.state.intervalStartedAt,
      endedAt,
      category: this.state.category,
    };

    // ignore tiny intervals (noise)
    if (new Date(payload.endedAt).getTime() - new Date(payload.startedAt).getTime() < 1000) return;
    await sendInterval(payload);
  }

  private async closeIntervalAndOpenNew(nextCategory: Category, _reason: string) {
    const endedAt = nowIso();
    try {
      await this.closeIntervalAndSend(endedAt);
    } catch {
      // v1: ignore send errors (dashboard will show gaps). can be improved later.
    }

    this.state = {
      ...this.state,
      category: nextCategory,
      intervalStartedAt: endedAt,
    };
    this.emit();
  }
}

