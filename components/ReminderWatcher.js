"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCircle2, X } from "lucide-react";
import { formatDateTime } from "@/lib/constants";

export default function ReminderWatcher() {
  const [dueReminders, setDueReminders] = useState([]);
  const [hiddenIds, setHiddenIds] = useState(() => new Set());
  const notifiedRef = useRef(new Set());

  const checkDueReminders = useCallback(async () => {
    try {
      const res = await fetch("/api/reminders?dueOnly=true", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      const list = Array.isArray(data.reminders) ? data.reminders : [];

      for (const rem of list) {
        if (rem.status === "Pending" && !notifiedRef.current.has(rem._id)) {
          notifiedRef.current.add(rem._id);

          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            try {
              new Notification(rem.title, {
                body: `${rem.application?.companyName || "Placement"} · Event: ${formatDateTime(
                  rem.eventAt
                )}`,
                tag: `placed-reminder-${rem._id}`,
              });
            } catch {}
          }

          fetch(`/api/reminders/${rem._id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "Triggered" }),
          }).catch(() => {});
        }
      }

      setDueReminders(list);
    } catch {}
  }, []);

  useEffect(() => {
    checkDueReminders();
    const timer = setInterval(checkDueReminders, 30000);
    const onCustomRefresh = () => checkDueReminders();
    window.addEventListener("placed:reminders-updated", onCustomRefresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("placed:reminders-updated", onCustomRefresh);
    };
  }, [checkDueReminders]);

  const handleComplete = async (id) => {
    try {
      const res = await fetch(`/api/reminders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Completed" }),
      });
      if (!res.ok) return;
      setDueReminders((prev) => prev.filter((r) => r._id !== id));
      window.dispatchEvent(new Event("placed:reminders-updated"));
    } catch {}
  };

  const handleHide = (id) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const visible = dueReminders.filter((r) => !hiddenIds.has(r._id));
  if (visible.length === 0) return null;

  return (
    <div className="mb-5 space-y-2.5">
      {visible.slice(0, 3).map((rem) => (
        <div
          key={rem._id}
          role="alert"
          className="animate-rise flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/90 bg-amber-50/95 px-4 py-3 text-sm text-amber-950 shadow-sm"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-200/70 text-amber-900">
              <Bell className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <div className="font-semibold">{rem.title}</div>
              <div className="font-mono-num text-[11px] text-amber-800">
                {rem.application?.companyName || "Placement"} · Event:{" "}
                {formatDateTime(rem.eventAt)}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {rem.applicationId && (
              <Link
                href={`/applications/${rem.applicationId}`}
                className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100"
              >
                Open
              </Link>
            )}
            <button
              type="button"
              onClick={() => handleComplete(rem._id)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Done & Remove</span>
            </button>
            <button
              type="button"
              onClick={() => handleHide(rem._id)}
              aria-label="Hide alert banner"
              className="rounded-lg p-1 text-amber-700 transition-colors hover:bg-amber-200/60"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
