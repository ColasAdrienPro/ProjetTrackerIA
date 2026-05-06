"use client";

import { useEffect, useMemo, useState } from "react";
import type { CategoryTotals, ReportResponse } from "../../lib/types";
import { formatHms } from "../../lib/format";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function emptyTotals(): CategoryTotals {
  return { coding: 0, web: 0, communication: 0, idle: 0 };
}

function secondsToHours(seconds: number) {
  return Math.round((seconds / 3600) * 10) / 10;
}

export default function DashboardPage() {
  const [data, setData] = useState<ReportResponse>({
    today: emptyTotals(),
    week: emptyTotals(),
    last7Days: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      const res = await fetch("/api/report", { cache: "no-store" });
      const json = (await res.json()) as ReportResponse;
      if (alive) setData(json);
      if (alive) setLoading(false);
    }
    void load();
    const t = window.setInterval(load, 15_000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, []);

  const donutData = useMemo(
    () => [
      { name: "Coding", value: data.today.coding, fill: "#10B981" },
      { name: "Web", value: data.today.web, fill: "#3B82F6" },
      { name: "Comm", value: data.today.communication, fill: "#A855F7" },
      { name: "Idle", value: data.today.idle, fill: "#F43F5E" },
    ],
    [data.today],
  );

  const totalToday = Object.values(data.today).reduce((a, b) => a + b, 0);
  const totalWeek = Object.values(data.week).reduce((a, b) => a + b, 0);

  return (
    <div className="min-h-screen bg-[#F8F9FF] text-slate-900">
      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-600">DevTrack Pro</div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Dashboard</h1>
            <div className="mt-2 text-sm text-slate-600">
              {loading ? "Chargement…" : "Mise à jour auto toutes les 15s"}
            </div>
          </div>
          <div className="flex gap-3">
            <a
              href="/tracker"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              Ouvrir le tracker
            </a>
            <a
              href="/api/export.csv"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Export CSV
            </a>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="text-xs font-semibold text-slate-600">Temps total aujourd’hui</div>
            <div className="mt-2 font-mono text-3xl">{formatHms(totalToday)}</div>
            <div className="mt-2 text-sm text-slate-600">
              {secondsToHours(totalToday)}h
            </div>
          </div>
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="text-xs font-semibold text-slate-600">Temps total (7 jours)</div>
            <div className="mt-2 font-mono text-3xl">{formatHms(totalWeek)}</div>
            <div className="mt-2 text-sm text-slate-600">
              {secondsToHours(totalWeek)}h
            </div>
          </div>
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="text-xs font-semibold text-slate-600">Ratio actif / idle (aujourd’hui)</div>
            <div className="mt-2 text-sm text-slate-700">
              Actif: <span className="font-semibold">{formatHms(totalToday - data.today.idle)}</span>
            </div>
            <div className="mt-1 text-sm text-slate-700">
              Idle: <span className="font-semibold">{formatHms(data.today.idle)}</span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-rose-500"
                style={{
                  width: totalToday > 0 ? `${Math.round((data.today.idle / totalToday) * 100)}%` : "0%",
                }}
              />
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="text-sm font-semibold">Répartition (aujourd’hui)</div>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                  />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 text-xs text-slate-500">
              Unités: secondes (v1)
            </div>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="text-sm font-semibold">Tendance 7 jours</div>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.last7Days}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="coding" stackId="a" fill="#10B981" />
                  <Bar dataKey="web" stackId="a" fill="#3B82F6" />
                  <Bar dataKey="communication" stackId="a" fill="#A855F7" />
                  <Bar dataKey="idle" stackId="a" fill="#F43F5E" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 text-xs text-slate-500">
              Unités: secondes (v1)
            </div>
          </div>
        </div>

        <div className="mt-6 text-xs text-slate-500">
          Limitation v1: web-only — l’app ne peut pas classifier l’activité des autres onglets sans extension navigateur.
        </div>
      </div>
    </div>
  );
}

