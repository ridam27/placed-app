"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Briefcase,
  Clock,
  CheckCircle2,
  XCircle,
  Layers,
  CalendarClock,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import ApplicationFormModal from "@/components/ApplicationFormModal";
import RoundTimeline from "@/components/RoundTimeline";
import { formatDate, formatDateTime } from "@/lib/constants";

const STAT_CARDS = [
  { key: "total", label: "Total Applications", icon: Layers, accent: "text-slate-900 bg-slate-100" },
  { key: "ongoing", label: "Ongoing", icon: Briefcase, accent: "text-amber-700 bg-amber-50" },
  { key: "awaitingResponse", label: "Awaiting Response", icon: Clock, accent: "text-violet-700 bg-violet-50" },
  { key: "completed", label: "Selected", icon: CheckCircle2, accent: "text-emerald-700 bg-emerald-50" },
  { key: "rejected", label: "Rejected", icon: XCircle, accent: "text-rose-700 bg-rose-50" },
];

export default function DashboardClient() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load dashboard.");
        setData(null);
        return;
      }
      setData(json);
    } catch (err) {
      setError(err.message || "Network error while loading dashboard.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const onRefresh = () => loadDashboard();
    window.addEventListener("placed:reminders-updated", onRefresh);
    return () => window.removeEventListener("placed:reminders-updated", onRefresh);
  }, [loadDashboard]);

  const summary = data?.summary || {
    total: 0,
    ongoing: 0,
    awaitingResponse: 0,
    completed: 0,
    rejected: 0,
    archived: 0,
  };
  const recent = data?.recentApplications || [];
  const upcomingEvents = data?.upcomingEvents || [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Overview of your campus placement applications and recent updates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            aria-label="Refresh dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            <span>Add Application</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {STAT_CARDS.map(({ key, label, icon: Icon, accent }) => (
          <div
            key={key}
            className="flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">{label}</span>
              <span className={`shrink-0 rounded-lg p-1.5 ${accent}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 text-2xl font-semibold text-slate-900">
              {loading ? "—" : summary[key]}
            </div>
          </div>
        ))}
      </section>

      <div className="grid min-w-0 gap-6 lg:grid-cols-3">
        {/* Recently Updated Applications */}
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Recently Updated Applications
            </h2>
            <Link
              href="/applications"
              className="text-sm font-medium text-slate-600 hover:text-slate-900 hover:underline"
            >
              View all
            </Link>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">Loading...</p>
          ) : recent.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-slate-700">No applications yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Click &ldquo;Add Application&rdquo; to track your first company.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.map((app) => (
                <li key={app._id} className="py-3">
                    <Link
                      href={`/applications/${app._id}`}
                      className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-slate-50"
                    >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-slate-900">
                        {app.companyName}
                      </div>
                      <div className="truncate text-xs text-slate-500">
                        {app.jobRole}
                        {app.package ? ` · ${app.package}` : ""}
                      </div>
                      {app.rounds?.length > 0 && (
                        <div className="mt-2">
                          <RoundTimeline rounds={app.rounds} compact />
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-xs text-slate-400">
                        {formatDate(app.updatedAt)}
                      </span>
                      <StatusBadge status={app.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {summary.archived > 0 && !loading && (
            <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
              {summary.archived} archived application{summary.archived === 1 ? "" : "s"} hidden from dashboard counts.{" "}
              <Link href="/applications" className="font-medium text-slate-700 hover:underline">
                Manage
              </Link>
            </div>
          )}
        </section>

        {/* Upcoming Events */}
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Upcoming Events
            </h2>
            <CalendarClock className="h-4 w-4 text-slate-400" />
          </div>
          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">Loading...</p>
          ) : upcomingEvents.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-slate-700">No upcoming events</p>
              <p className="mt-1 text-xs text-slate-500">
                Schedule a hiring round date or add a reminder to see it here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcomingEvents.map((event) => (
                <li key={event._id} className="py-3">
                  <Link
                    href={`/applications/${event.applicationId}`}
                    className="block rounded-lg px-2 py-1 transition-colors hover:bg-slate-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {event.title}
                      </span>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          event.type === "reminder"
                            ? "border-amber-200 bg-amber-50 text-amber-700"
                            : "border-sky-200 bg-sky-50 text-sky-700"
                        }`}
                      >
                        {event.type === "reminder" ? "Reminder" : "Round"}
                      </span>
                    </div>
                    <div className="truncate text-xs text-slate-600">
                      {event.companyName}
                      {event.mode && event.mode !== "Not Set" ? ` · ${event.mode}` : ""}
                    </div>
                    <div className="mt-1 text-xs font-medium text-amber-700">
                      {formatDateTime(event.eventAt)}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ApplicationFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={loadDashboard}
      />
    </div>
  );
}
