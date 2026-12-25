import SystemStatus from "@/components/SystemStatus";

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Phase 1 setup complete: Next.js app shell, API routes, Tailwind CSS, and MongoDB connection wiring.
        </p>
      </div>

      <SystemStatus />

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">Upcoming Build Phases</h2>
        <ol className="mt-3 space-y-2 text-sm text-slate-600">
          <li>
            <span className="font-medium text-emerald-700">Phase 1 (Current):</span> Next.js, Tailwind CSS, API health route, and MongoDB connection setup.
          </li>
          <li>
            <span className="font-medium text-slate-900">Phase 2:</span> Application CRUD and dashboard summary metrics.
          </li>
          <li>
            <span className="font-medium text-slate-900">Phase 3:</span> Dynamic hiring rounds and visual dot-and-bar timeline.
          </li>
          <li>
            <span className="font-medium text-slate-900">Phase 4:</span> Resume Library (names only).
          </li>
          <li>
            <span className="font-medium text-slate-900">Phase 5:</span> Placement email records and document attachments.
          </li>
          <li>
            <span className="font-medium text-slate-900">Phase 6:</span> Gemini AI extraction with manual review and confirmation.
          </li>
          <li>
            <span className="font-medium text-slate-900">Phase 7:</span> Reminders, events, and activity history.
          </li>
          <li>
            <span className="font-medium text-slate-900">Phase 8:</span> Search, filters, validation, and error handling polish.
          </li>
        </ol>
      </section>
    </div>
  );
}
