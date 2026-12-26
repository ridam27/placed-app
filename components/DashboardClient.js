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
  ArrowUpRight,
  Bell,
} from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import ApplicationFormModal from "@/components/ApplicationFormModal";
import RoundTimeline from "@/components/RoundTimeline";
import {
  formatDate,
  formatDateTime,
  getCompanyAvatarStyle,
  getCompanyMonogram,
  getRoundVisualState,
} from "@/lib/constants";

const STAT_CARDS = [
  {
    key: "total",
    label: "Total Applications",
    icon: Layers,
    iconStyle: "text-[#141210] bg-[#f2efe8] border-[#e4e0d8]",
    topBar: "bg-[#141210]",
  },
  {
    key: "ongoing",
    label: "Ongoing",
    icon: Briefcase,
    iconStyle: "text-amber-800 bg-amber-50 border-amber-200/80",
    topBar: "bg-amber-500",
  },
  {
    key: "awaitingResponse",
    label: "Awaiting Response",
    icon: Clock,
    iconStyle: "text-violet-800 bg-violet-50 border-violet-200/80",
    topBar: "bg-violet-500",
  },
  {
    key: "completed",
    label: "Selected",
    icon: CheckCircle2,
    iconStyle: "text-emerald-800 bg-emerald-50 border-emerald-200/80",
    topBar: "bg-emerald-600",
  },
  {
    key: "rejected",
    label: "Rejected",
    icon: XCircle,
    iconStyle: "text-rose-800 bg-rose-50 border-rose-200/80",
    topBar: "bg-rose-600",
  },
];

function getRoundProgress(rounds = []) {
  if (!rounds.length) return null;
  const done = rounds.filter(
    (r) => getRoundVisualState(r) === "completed"
  ).length;
  return { done, total: rounds.length };
}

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
    return () =>
      window.removeEventListener("placed:reminders-updated", onRefresh);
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

  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      {/* Header */}
      <header className="animate-rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8377]">
            {todayLabel}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#141210]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#5c574f]">
            A live overview of your campus placement pipeline and upcoming rounds.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            aria-label="Refresh dashboard"
            className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            <span>Add Application</span>
          </button>
        </div>
      </header>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Bento Row */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {STAT_CARDS.map(({ key, label, icon: Icon, iconStyle, topBar }, idx) => (
          <div
            key={key}
            style={{ animationDelay: `${idx * 45}ms` }}
            className="card-surface card-interactive animate-rise group relative flex min-w-0 flex-col justify-between overflow-hidden p-4"
          >
            <span
              className={`absolute inset-x-0 top-0 h-[2.5px] opacity-0 transition-opacity duration-200 group-hover:opacity-100 ${topBar}`}
            />
            <div className="flex items-start justify-between gap-2">
              <span className="text-[12px] font-medium text-[#5c574f]">
                {label}
              </span>
              <span
                className={`shrink-0 rounded-lg border p-1.5 ${iconStyle}`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-4 font-mono-num text-3xl font-semibold tracking-tight text-[#141210]">
              {loading ? "—" : summary[key]}
            </div>
          </div>
        ))}
      </section>

      {/* Main Content Split */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-3">
        {/* Recently Updated Applications */}
        <section
          style={{ animationDelay: "180ms" }}
          className="card-surface animate-rise min-w-0 p-5 sm:p-6 lg:col-span-2"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#ece8df] pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold tracking-tight text-[#141210]">
                Recently Updated
              </h2>
              <p className="text-xs text-[#8a8377]">
                Latest active applications and hiring round progress
              </p>
            </div>
            <Link
              href="/applications"
              className="group inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#5c574f] transition-colors hover:bg-[#f5f3ee] hover:text-[#141210]"
            >
              <span>View all</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 py-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-xl bg-[#f5f3ee]"
                />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[#e4e0d8] bg-[#faf8f4] text-[#8a8377]">
                <Briefcase className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#141210]">
                No applications yet
              </p>
              <p className="mt-1 text-xs text-[#8a8377]">
                Click &ldquo;Add Application&rdquo; to start tracking your campus drives.
              </p>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-[#f0ece3]">
              {recent.map((app) => {
                const progress = getRoundProgress(app.rounds || []);
                return (
                  <li key={app._id} className="py-2">
                    <Link
                      href={`/applications/${app._id}`}
                      className="group flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-[#faf8f4]"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-display text-xs font-semibold ${getCompanyAvatarStyle(
                            app.companyName
                          )}`}
                        >
                          {getCompanyMonogram(app.companyName)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-[#141210] group-hover:underline">
                              {app.companyName}
                            </span>
                            {progress && (
                              <span className="font-mono-num shrink-0 rounded-md bg-[#f2efe8] px-1.5 py-0.5 text-[10px] font-medium text-[#5c574f]">
                                {progress.done}/{progress.total}
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs text-[#5c574f]">
                            {app.jobRole}
                            {app.package ? ` · ${app.package}` : ""}
                          </div>
                          {app.rounds?.length > 0 && (
                            <div className="mt-2">
                              <RoundTimeline rounds={app.rounds} compact />
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1.5 pl-13 sm:pl-0">
                        <StatusBadge status={app.status} />
                        <span className="font-mono-num text-[11px] text-[#8a8377]">
                          {formatDate(app.updatedAt)}
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {summary.archived > 0 && !loading && (
            <div className="mt-3 flex items-center justify-between border-t border-[#ece8df] pt-3 text-xs text-[#8a8377]">
              <span>
                {summary.archived} archived application
                {summary.archived === 1 ? "" : "s"} hidden from counts.
              </span>
              <Link
                href="/applications"
                className="font-medium text-[#141210] hover:underline"
              >
                Manage →
              </Link>
            </div>
          )}
        </section>

        {/* Upcoming Events */}
        <section
          style={{ animationDelay: "230ms" }}
          className="card-surface animate-rise min-w-0 p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#ece8df] pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold tracking-tight text-[#141210]">
                Upcoming Events
              </h2>
              <p className="text-xs text-[#8a8377]">Rounds & active reminders</p>
            </div>
            <span className="rounded-lg border border-[#e4e0d8] bg-[#faf8f4] p-1.5 text-[#5c574f]">
              <CalendarClock className="h-4 w-4" />
            </span>
          </div>

          {loading ? (
            <div className="space-y-3 py-6">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-xl bg-[#f5f3ee]"
                />
              ))}
            </div>
          ) : upcomingEvents.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[#e4e0d8] bg-[#faf8f4] text-[#8a8377]">
                <Bell className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#141210]">
                All clear ahead
              </p>
              <p className="mt-1 text-xs text-[#8a8377]">
                Schedule a hiring round date or add a reminder to see it here.
              </p>
            </div>
          ) : (
            <ul className="relative mt-4 space-y-3 before:absolute before:top-2 before:bottom-2 before:left-[9px] before:w-[1.5px] before:bg-[#ece8df]">
              {upcomingEvents.map((event) => {
                const isRem = event.type === "reminder";
                return (
                  <li key={event._id} className="relative pl-7">
                    <span
                      className={`absolute top-3 left-1 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                        isRem ? "bg-amber-500" : "bg-sky-600"
                      }`}
                    />
                    <Link
                      href={`/applications/${event.applicationId}`}
                      className="block rounded-xl border border-transparent p-2.5 transition-all hover:border-[#e4e0d8] hover:bg-[#faf8f4]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="min-w-0 truncate text-sm font-semibold text-[#141210]">
                          {event.title}
                        </span>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                            isRem
                              ? "border-amber-200 bg-amber-50 text-amber-800"
                              : "border-sky-200 bg-sky-50 text-sky-800"
                          }`}
                        >
                          {isRem ? "Reminder" : "Round"}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-xs text-[#5c574f]">
                        {event.companyName}
                        {event.mode && event.mode !== "Not Set"
                          ? ` · ${event.mode}`
                          : ""}
                      </div>
                      <div className="mt-1.5 font-mono-num text-[11px] font-medium text-amber-800">
                        {formatDateTime(event.eventAt)}
                      </div>
                    </Link>
                  </li>
                );
              })}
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
