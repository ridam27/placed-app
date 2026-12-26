"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCircle2, History, RefreshCw } from "lucide-react";
import { formatDateTime } from "@/lib/constants";

export default function ApplicationExtras({ applicationId }) {
  const [reminders, setReminders] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadExtras = useCallback(async () => {
    setLoading(true);
    try {
      const [remRes, logRes] = await Promise.all([
        fetch(`/api/reminders?applicationId=${applicationId}`, {
          cache: "no-store",
        }),
        fetch(`/api/applications/${applicationId}/activity`, {
          cache: "no-store",
        }),
      ]);
      const [remData, logData] = await Promise.all([
        remRes.json(),
        logRes.json(),
      ]);
      if (remRes.ok) setReminders(remData.reminders || []);
      if (logRes.ok) setLogs(logData.logs || []);
    } catch {} finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    loadExtras();
    const onRefresh = () => loadExtras();
    window.addEventListener("placed:reminders-updated", onRefresh);
    return () => window.removeEventListener("placed:reminders-updated", onRefresh);
  }, [loadExtras]);

  const handleComplete = async (id) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/reminders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Completed" }),
      });
      if (res.ok) {
        window.dispatchEvent(new Event("placed:reminders-updated"));
        await loadExtras();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Linked Reminders */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Bell className="h-4 w-4 text-slate-500" />
            <span>Reminders ({reminders.length})</span>
          </h2>
          <Link
            href="/reminders"
            className="text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
          >
            Manage
          </Link>
        </div>

        {loading ? (
          <p className="py-6 text-center text-xs text-slate-500">Loading...</p>
        ) : reminders.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No active reminders. Schedule a round date to auto-create reminders.
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {reminders.map((rem) => (
              <li
                key={rem._id}
                className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-slate-900">{rem.title}</div>
                  <div className="mt-0.5 text-slate-500">
                    Notify: {formatDateTime(rem.remindAt)}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyId === rem._id}
                  onClick={() => handleComplete(rem._id)}
                  title="Mark completed & remove"
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Done</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Activity History */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <History className="h-4 w-4 text-slate-500" />
            <span>Activity History</span>
          </h2>
          <button
            type="button"
            onClick={loadExtras}
            title="Refresh activity history"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {loading ? (
          <p className="py-6 text-center text-xs text-slate-500">Loading...</p>
        ) : logs.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No activity logged yet.
          </p>
        ) : (
          <ul className="mt-3 max-h-72 space-y-3 overflow-y-auto pr-1">
            {logs.map((log) => (
              <li
                key={log._id}
                className="relative border-l-2 border-slate-200 pl-3 text-xs"
              >
                <div className="font-medium text-slate-800">{log.details}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  {formatDateTime(log.createdAt)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
