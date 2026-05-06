"use client";

import { useEffect, useMemo, useState } from "react";
import { ActivityTracker, type TrackerState } from "../../activity-tracker";
import { formatHms } from "../../lib/format";

const CATEGORY_LABEL: Record<TrackerState["category"], string> = {
  coding: "Codage",
  web: "Web",
  communication: "Communication",
  idle: "Inactivité",
};

export default function TrackerPage() {
  const tracker = useMemo(() => new ActivityTracker(), []);
  const [state, setState] = useState<TrackerState>(tracker.getState());
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const unsubscribe = tracker.subscribe(setState);
    const stop = tracker.start();
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      window.clearInterval(t);
      unsubscribe();
      stop();
    };
  }, [tracker]);

  const sessionSeconds = Math.floor((nowMs - new Date(state.sessionStartedAt).getTime()) / 1000);
  const statusColor =
    state.status === "idle" ? "bg-rose-500" : "bg-emerald-500";

  return (
    <div className="min-h-screen bg-[#F8F9FF] text-slate-900">
      <div className="mx-auto max-w-xl p-6">
        <div className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center justify-between border-b border-slate-100 p-4">
            <div className="flex items-center gap-3">
              <span className={`h-3 w-3 rounded-full ${statusColor}`} />
              <div className="font-semibold">
                {state.status === "idle" ? "Inactif" : "Suivi actif"}
              </div>
            </div>
            <div className="text-xs text-slate-500">DevTrack Pro</div>
          </div>

          <div className="p-6">
            <div className="text-sm font-medium text-slate-600">Activité actuelle</div>
            <div className="mt-1 text-2xl font-semibold text-slate-900">
              {CATEGORY_LABEL[state.category]}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-slate-50 p-4 ring-1 ring-slate-100">
                <div className="text-xs font-medium text-slate-600">Session</div>
                <div className="mt-2 font-mono text-2xl">{formatHms(sessionSeconds)}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-4 ring-1 ring-slate-100">
                <div className="text-xs font-medium text-slate-600">Dernière action</div>
                <div className="mt-2 text-sm text-slate-900">
                  {new Date(state.lastInputAt).toLocaleTimeString()}
                </div>
              </div>
            </div>

            {state.status === "idle" ? (
              <div className="mt-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-900">
                <div className="font-semibold">Inactivité détectée</div>
                <div className="mt-1 text-sm">
                  Bouge la souris ou appuie sur une touche pour reprendre.
                </div>
              </div>
            ) : null}

            <div className="mt-6 flex gap-3">
              <a
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Ouvrir le dashboard
              </a>
              <a
                href="/api/export.csv"
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50"
              >
                Export CSV
              </a>
            </div>
          </div>
        </div>

        <div className="mt-4 text-xs text-slate-500">
          Limitation v1: web-only — le suivi est fiable uniquement dans l’onglet où cette page est ouverte.
        </div>
      </div>
    </div>
  );
}

