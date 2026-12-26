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
    } catch {
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    loadExtras();
    const onRefresh = () => loadExtras();
    window.addEventListener("placed:reminders-updated", onRefresh);
    return () =>
      window.removeEventListener("placed:reminders-updated", onRefresh);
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
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      style={{ animationDelay: "140ms" }}
      className="animate-rise grid gap-5 md:grid-cols-2"
    >
      {/* Linked Reminders */}
      <section className="card-surface p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-[#ece8df] pb-3.5">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#141210]">
            <Bell className="h-4 w-4 text-amber-600" />
            <span>Reminders ({reminders.length})</span>
          </h2>
          <Link
            href="/reminders"
            className="text-xs font-medium text-[#5c574f] transition-colors hover:text-[#141210] hover:underline"
          >
            Manage →
          </Link>
        </div>

        {loading ? (
          <div className="mt-3 h-20 animate-pulse rounded-xl bg-[#f5f3ee]" />
        ) : reminders.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#8a8377]">
            No active reminders. Schedule a round date to auto-create reminders.
          </p>
        ) : (
          <ul className="mt-3.5 space-y-2.5">
            {reminders.map((rem) => (
              <li
                key={rem._id}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#ece8df] bg-[#faf8f4] p-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#141210]">
                    {rem.title}
                  </div>
                  <div className="mt-1 font-mono-num text-[11px] text-[#5c574f]">
                    Notify: {formatDateTime(rem.remindAt)}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyId === rem._id}
                  onClick={() => handleComplete(rem._id)}
                  title="Mark completed & remove"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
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
      <section className="card-surface p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-[#ece8df] pb-3.5">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#141210]">
            <History className="h-4 w-4 text-[#5c574f]" />
            <span>Activity History</span>
          </h2>
          <button
            type="button"
            onClick={loadExtras}
            title="Refresh activity history"
            className="rounded-lg p-1.5 text-[#8a8377] transition-colors hover:bg-[#f2efe8] hover:text-[#141210]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
          </button>
        </div>

        {loading ? (
          <div className="mt-3 h-20 animate-pulse rounded-xl bg-[#f5f3ee]" />
        ) : logs.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#8a8377]">
            No activity logged yet.
          </p>
        ) : (
          <ul className="relative mt-4 max-h-72 space-y-3.5 overflow-y-auto pr-1 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-[1.5px] before:bg-[#ece8df]">
            {logs.map((log) => (
              <li key={log._id} className="relative pl-5 text-xs">
                <span className="absolute top-1.5 left-0.5 h-2 w-2 rounded-full bg-[#cbc4b6] ring-4 ring-white" />
                <div className="font-medium text-[#2a2622]">{log.details}</div>
                <div className="mt-0.5 font-mono-num text-[11px] text-[#8a8377]">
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
