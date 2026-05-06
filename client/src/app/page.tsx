import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F8F9FF] text-slate-900">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
          <div className="text-sm font-semibold text-slate-600">DevTrack Pro</div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Suivi de productivité en temps réel
          </h1>
          <p className="mt-3 text-slate-600">
            v1 web-only: le suivi est fiable uniquement dans l’onglet où l’app est ouverte.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/tracker"
              className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Ouvrir le tracker (dev)
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"
            >
              Ouvrir le dashboard (superviseur)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
