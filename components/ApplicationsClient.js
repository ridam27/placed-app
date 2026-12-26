"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  Archive,
  ArchiveRestore,
  Pencil,
  Trash2,
  ExternalLink,
  Briefcase,
  CalendarClock,
  LayoutGrid,
  Table2,
  X,
  AlertCircle,
  FileText,
} from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import ApplicationFormModal from "@/components/ApplicationFormModal";
import ConfirmModal from "@/components/ConfirmModal";
import RoundTimeline from "@/components/RoundTimeline";
import {
  APPLICATION_STATUSES,
  formatDate,
  getCompanyAvatarStyle,
  getCompanyMonogram,
  getRoundVisualState,
} from "@/lib/constants";

function getProgressStats(rounds = []) {
  if (!rounds.length) return { done: 0, total: 0, pct: 0 };
  const done = rounds.filter(
    (r) => getRoundVisualState(r) === "completed"
  ).length;
  return {
    done,
    total: rounds.length,
    pct: Math.round((done / rounds.length) * 100),
  };
}

export default function ApplicationsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [applications, setApplications] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [availableRounds, setAvailableRounds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState("cards");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [resumeFilter, setResumeFilter] = useState(
    () => searchParams.get("resumeId") || "all"
  );
  const [roundFilter, setRoundFilter] = useState("all");
  const [upcomingOnly, setUpcomingOnly] = useState(false);
  const [sortKey, setSortKey] = useState("updated_desc");
  const [archivedView, setArchivedView] = useState("false");

  const [formOpen, setFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionBusyId, setActionBusyId] = useState(null);

  useEffect(() => {
    fetch("/api/resumes?archived=all", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.resumes)) {
          setResumes(data.resumes);
        }
      })
      .catch(() => {});
  }, []);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (resumeFilter !== "all") params.set("resumeId", resumeFilter);
      if (roundFilter !== "all") params.set("round", roundFilter);
      if (upcomingOnly) params.set("upcoming", "true");
      if (sortKey !== "updated_desc") params.set("sort", sortKey);
      params.set("archived", archivedView);

      const res = await fetch(`/api/applications?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load applications.");
        setApplications([]);
        return;
      }
      setApplications(data.applications || []);
      if (Array.isArray(data.availableRounds)) {
        setAvailableRounds(data.availableRounds);
      }
    } catch (err) {
      setError(err.message || "Network error while loading applications.");
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [
    search,
    statusFilter,
    resumeFilter,
    roundFilter,
    upcomingOnly,
    sortKey,
    archivedView,
  ]);

  useEffect(() => {
    const timer = setTimeout(loadApplications, 200);
    return () => clearTimeout(timer);
  }, [loadApplications]);

  const handleToggleArchive = async (app) => {
    setActionBusyId(app._id);
    setError("");
    try {
      const isArchived = Boolean(app.archivedAt);
      const res = await fetch(`/api/applications/${app._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archivedAt: isArchived ? null : true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update archive status.");
        return;
      }
      await loadApplications();
    } catch (err) {
      setError(err.message || "Network error while updating application.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/applications/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete application.");
        return;
      }
      setDeleteTarget(null);
      await loadApplications();
    } catch (err) {
      setError(err.message || "Network error while deleting application.");
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(
    search ||
      statusFilter !== "all" ||
      resumeFilter !== "all" ||
      roundFilter !== "all" ||
      upcomingOnly ||
      archivedView !== "false" ||
      sortKey !== "updated_desc"
  );

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setResumeFilter("all");
    setRoundFilter("all");
    setUpcomingOnly(false);
    setArchivedView("false");
    setSortKey("updated_desc");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <header className="animate-rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8377]">
            Pipeline
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#141210]">
            Applications
          </h1>
          <p className="mt-1 text-sm text-[#5c574f]">
            Track, filter, archive, and inspect every company in your drive list.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Card / Table Switcher */}
          <div className="inline-flex items-center rounded-xl border border-[#e4e0d8] bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              aria-label="Cards view"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                viewMode === "cards"
                  ? "bg-[#141210] text-[#faf8f4]"
                  : "text-[#5c574f] hover:text-[#141210]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table view"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                viewMode === "table"
                  ? "bg-[#141210] text-[#faf8f4]"
                  : "text-[#5c574f] hover:text-[#141210]"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              <span>Table</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingApp(null);
              setFormOpen(true);
            }}
            className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            <span>Add Application</span>
          </button>
        </div>
      </header>

      {/* Filter Bar */}
      <section
        style={{ animationDelay: "60ms" }}
        className="card-surface animate-rise space-y-3 p-4"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8a8377]" />
            <input
              id="appsSearch"
              name="search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by company or job role..."
              className="field-input w-full rounded-xl py-2 pr-3 pl-9 text-sm"
            />
          </div>

          <select
            id="appsSort"
            name="sort"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value)}
            aria-label="Sort applications"
            className="field-input w-full rounded-xl px-3 py-2 text-sm sm:w-auto"
          >
            <option value="updated_desc">Recently Updated</option>
            <option value="applied_desc">Newest Applied</option>
            <option value="applied_asc">Oldest Applied</option>
            <option value="company_asc">Company A–Z</option>
          </select>

          <select
            id="appsArchived"
            name="archived"
            value={archivedView}
            onChange={(e) => setArchivedView(e.target.value)}
            aria-label="Filter archived applications"
            className="field-input w-full rounded-xl px-3 py-2 text-sm sm:w-auto"
          >
            <option value="false">Active Only</option>
            <option value="true">Archived Only</option>
            <option value="all">All (incl. Archived)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            id="appsStatus"
            name="status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="field-input w-full rounded-xl px-3 py-1.5 text-sm sm:w-auto"
          >
            <option value="all">All Statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            id="appsRound"
            name="round"
            value={roundFilter}
            onChange={(e) => setRoundFilter(e.target.value)}
            aria-label="Filter by current round"
            className="field-input w-full rounded-xl px-3 py-1.5 text-sm sm:w-auto"
          >
            <option value="all">All Current Rounds</option>
            <option value="none">No Rounds Yet</option>
            {availableRounds.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            id="appsResume"
            name="resumeId"
            value={resumeFilter}
            onChange={(e) => setResumeFilter(e.target.value)}
            aria-label="Filter by resume"
            className="field-input w-full rounded-xl px-3 py-1.5 text-sm sm:w-auto"
          >
            <option value="all">All Resumes</option>
            <option value="none">No Resume Selected</option>
            {resumes.map((r) => (
              <option key={r._id} value={r._id}>
                {r.name}
                {r.archivedAt ? " (Archived)" : ""}
              </option>
            ))}
          </select>

          <label
            htmlFor="appsUpcoming"
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition-colors ${
              upcomingOnly
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-[#e4e0d8] bg-white text-[#5c574f] hover:bg-[#faf8f4] hover:text-[#141210]"
            }`}
          >
            <input
              id="appsUpcoming"
              name="upcoming"
              type="checkbox"
              checked={upcomingOnly}
              onChange={(e) => setUpcomingOnly(e.target.checked)}
              className="rounded border-stone-300 accent-amber-600"
            />
            <CalendarClock className="h-3.5 w-3.5 text-amber-600" />
            <span>Upcoming events</span>
          </label>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#5c574f] transition-colors hover:bg-[#f2efe8] hover:text-[#141210]"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="card-surface h-52 animate-pulse bg-white/80"
            />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="card-surface border-dashed border-[#d4cec2] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e4e0d8] bg-[#faf8f4] text-[#8a8377]">
            <Briefcase className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-base font-semibold text-[#141210]">
            {hasFilters ? "No matching applications" : "No applications yet"}
          </h2>
          <p className="mt-1 text-sm text-[#5c574f]">
            {hasFilters
              ? "Try adjusting your search or clearing active filters."
              : "Add your first campus placement application to begin tracking."}
          </p>
          {!hasFilters && (
            <button
              type="button"
              onClick={() => {
                setEditingApp(null);
                setFormOpen(true);
              }}
              className="btn-primary mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium"
            >
              <Plus className="h-4 w-4" />
              <span>Add Application</span>
            </button>
          )}
        </div>
      ) : viewMode === "table" ? (
        /* Editorial Table View */
        <div className="card-surface animate-rise overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#ece8df] bg-[#faf8f4] text-[11px] font-medium uppercase tracking-[0.08em] text-[#8a8377]">
                  <th className="px-5 py-3.5">Company & Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Hiring Progress</th>
                  <th className="px-4 py-3.5">Package</th>
                  <th className="px-4 py-3.5">Resume</th>
                  <th className="px-4 py-3.5">Applied</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ece3]">
                {applications.map((app) => {
                  const isArchived = Boolean(app.archivedAt);
                  const busy = actionBusyId === app._id;
                  const stats = getProgressStats(app.rounds || []);

                  return (
                    <tr
                      key={app._id}
                      className={`group transition-colors hover:bg-[#faf8f4] ${
                        isArchived ? "bg-[#faf8f4]/70 opacity-80" : "bg-white"
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/applications/${app._id}`}
                          className="flex items-center gap-3"
                        >
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-display text-xs font-semibold ${getCompanyAvatarStyle(
                              app.companyName
                            )}`}
                          >
                            {getCompanyMonogram(app.companyName)}
                          </span>
                          <div className="min-w-0 max-w-[210px]">
                            <div className="truncate font-semibold text-[#141210] group-hover:underline">
                              {app.companyName}
                            </div>
                            <div className="truncate text-xs text-[#5c574f]">
                              {app.jobRole}
                            </div>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={app.status} />
                          {isArchived && (
                            <span className="rounded-full border border-stone-300 bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                              Archived
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {stats.total > 0 ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <RoundTimeline
                                rounds={app.rounds || []}
                                compact
                                onSelectRound={() =>
                                  router.push(`/applications/${app._id}`)
                                }
                              />
                              <span className="font-mono-num text-[11px] font-medium text-[#5c574f]">
                                {stats.done}/{stats.total}
                              </span>
                            </div>
                            {app.currentRound && (
                              <div className="max-w-[180px] truncate text-[11px] text-[#8a8377]">
                                {app.currentRound.name}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-[#8a8377]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="block max-w-[150px] truncate font-mono-num text-xs text-[#2a2622]">
                          {app.package || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="block max-w-[130px] truncate text-xs text-[#5c574f]">
                          {app.resume?.name || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono-num text-xs text-[#5c574f] whitespace-nowrap">
                        {formatDate(app.applicationDate)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingApp(app);
                              setFormOpen(true);
                            }}
                            title="Edit application"
                            aria-label={`Edit ${app.companyName}`}
                            className="rounded-lg p-1.5 text-[#5c574f] transition-colors hover:bg-[#efeae0] hover:text-[#141210]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleArchive(app)}
                            title={
                              isArchived
                                ? "Restore application"
                                : "Archive application"
                            }
                            aria-label={
                              isArchived
                                ? `Restore ${app.companyName}`
                                : `Archive ${app.companyName}`
                            }
                            className="rounded-lg p-1.5 text-[#5c574f] transition-colors hover:bg-[#efeae0] hover:text-[#141210] disabled:opacity-50"
                          >
                            {isArchived ? (
                              <ArchiveRestore className="h-3.5 w-3.5" />
                            ) : (
                              <Archive className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(app)}
                            title="Delete application"
                            aria-label={`Delete ${app.companyName}`}
                            className="rounded-lg p-1.5 text-[#5c574f] transition-colors hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Elevated Card Grid View */
        <div className="grid gap-4 md:grid-cols-2">
          {applications.map((app, idx) => {
            const isArchived = Boolean(app.archivedAt);
            const busy = actionBusyId === app._id;
            const stats = getProgressStats(app.rounds || []);

            return (
              <article
                key={app._id}
                style={{ animationDelay: `${Math.min(idx, 6) * 40}ms` }}
                className={`card-surface card-interactive animate-rise flex min-w-0 flex-col justify-between overflow-hidden p-5 ${
                  isArchived ? "bg-[#faf8f4]/80" : "bg-white"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-display text-sm font-semibold ${getCompanyAvatarStyle(
                          app.companyName
                        )}`}
                      >
                        {getCompanyMonogram(app.companyName)}
                      </span>
                      <div className="min-w-0">
                        <Link
                          href={`/applications/${app._id}`}
                          className="block truncate font-display text-[17px] font-semibold tracking-tight text-[#141210] hover:underline"
                        >
                          {app.companyName}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-[#5c574f]">
                          {app.jobRole}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                      {isArchived && (
                        <span className="rounded-full border border-stone-300 bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                          Archived
                        </span>
                      )}
                      <StatusBadge status={app.status} />
                    </div>
                  </div>

                  {/* Metadata Tiles */}
                  <dl className="mt-4 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-[#f0ece3] bg-[#faf8f4] px-3 py-2">
                      <dt className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a8377]">
                        Applied
                      </dt>
                      <dd className="mt-0.5 font-mono-num text-xs font-medium text-[#141210]">
                        {formatDate(app.applicationDate)}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-[#f0ece3] bg-[#faf8f4] px-3 py-2">
                      <dt className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a8377]">
                        Package
                      </dt>
                      <dd className="mt-0.5 truncate font-mono-num text-xs font-medium text-[#141210]">
                        {app.package || "—"}
                      </dd>
                    </div>
                  </dl>

                  {app.resume?.name && (
                    <div className="mt-3 flex items-center gap-1.5 text-xs text-[#5c574f]">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#8a8377]" />
                      <span className="truncate">
                        {app.resume.name}
                        {app.resume.archivedAt ? " (Archived)" : ""}
                      </span>
                    </div>
                  )}

                  {/* Connected Round Progress */}
                  <div className="mt-4 border-t border-[#f0ece3] pt-3.5">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-[#5c574f]">
                        Rounds
                        {stats.total > 0 && (
                          <span className="ml-1.5 font-mono-num text-[#8a8377]">
                            ({stats.done}/{stats.total} cleared)
                          </span>
                        )}
                      </span>
                      {app.hasUpcomingEvent && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                          <CalendarClock className="h-3 w-3" />
                          Upcoming
                        </span>
                      )}
                    </div>

                    {stats.total > 0 && (
                      <div className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#efeae0]">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                          style={{ width: `${stats.pct}%` }}
                        />
                      </div>
                    )}

                    <RoundTimeline
                      rounds={app.rounds || []}
                      compact
                      onSelectRound={() => router.push(`/applications/${app._id}`)}
                    />
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#f0ece3] pt-3">
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/applications/${app._id}`}
                      className="text-xs font-semibold text-[#141210] hover:underline"
                    >
                      View details →
                    </Link>
                    {app.jobLink && (
                      <a
                        href={app.jobLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#8a8377] transition-colors hover:text-[#141210]"
                      >
                        <span>Job link</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingApp(app);
                        setFormOpen(true);
                      }}
                      title="Edit application"
                      aria-label={`Edit ${app.companyName}`}
                      className="rounded-lg p-1.5 text-[#5c574f] transition-colors hover:bg-[#f2efe8] hover:text-[#141210]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleArchive(app)}
                      title={
                        isArchived
                          ? "Restore application"
                          : "Archive application"
                      }
                      aria-label={
                        isArchived
                          ? `Restore ${app.companyName}`
                          : `Archive ${app.companyName}`
                      }
                      className="rounded-lg p-1.5 text-[#5c574f] transition-colors hover:bg-[#f2efe8] hover:text-[#141210] disabled:opacity-50"
                    >
                      {isArchived ? (
                        <ArchiveRestore className="h-3.5 w-3.5" />
                      ) : (
                        <Archive className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(app)}
                      title="Delete application"
                      aria-label={`Delete ${app.companyName}`}
                      className="rounded-lg p-1.5 text-[#5c574f] transition-colors hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ApplicationFormModal
        open={formOpen}
        initialData={editingApp}
        onClose={() => {
          setFormOpen(false);
          setEditingApp(null);
        }}
        onSaved={loadApplications}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete application?"
        description={
          deleteTarget
            ? `Permanently delete ${deleteTarget.companyName} — ${deleteTarget.jobRole}? This cannot be undone. You can archive it instead to keep history.`
            : ""
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
