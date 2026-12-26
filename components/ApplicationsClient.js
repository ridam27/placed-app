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
  X,
  AlertCircle,
} from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import ApplicationFormModal from "@/components/ApplicationFormModal";
import ConfirmModal from "@/components/ConfirmModal";
import RoundTimeline from "@/components/RoundTimeline";
import { APPLICATION_STATUSES, formatDate } from "@/lib/constants";

export default function ApplicationsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [applications, setApplications] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [availableRounds, setAvailableRounds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [resumeFilter, setResumeFilter] = useState(
    () => searchParams.get("resumeId") || "all"
  );
  const [roundFilter, setRoundFilter] = useState("all");
  const [upcomingOnly, setUpcomingOnly] = useState(false);
  const [sortKey, setSortKey] = useState("updated_desc");
  const [archivedView, setArchivedView] = useState("false");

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

  const [formOpen, setFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionBusyId, setActionBusyId] = useState(null);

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
  }, [search, statusFilter, resumeFilter, roundFilter, upcomingOnly, sortKey, archivedView]);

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

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Applications
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track, edit, archive, and manage your campus placement applications.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingApp(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          <span>Add Application</span>
        </button>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="appsSearch"
              name="search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by company or job role..."
              className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <select
            id="appsSort"
            name="sort"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value)}
            aria-label="Sort applications"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-900 sm:w-auto"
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
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-900 sm:w-auto"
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
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-slate-900 sm:w-auto"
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
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-slate-900 sm:w-auto"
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
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-slate-900 sm:w-auto"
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
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            <input
              id="appsUpcoming"
              name="upcoming"
              type="checkbox"
              checked={upcomingOnly}
              onChange={(e) => setUpcomingOnly(e.target.checked)}
              className="rounded border-slate-300"
            />
            <CalendarClock className="h-3.5 w-3.5 text-amber-600" />
            <span>Upcoming events</span>
          </label>

          {(search ||
            statusFilter !== "all" ||
            resumeFilter !== "all" ||
            roundFilter !== "all" ||
            upcomingOnly ||
            archivedView !== "false" ||
            sortKey !== "updated_desc") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setResumeFilter("all");
                setRoundFilter("all");
                setUpcomingOnly(false);
                setArchivedView("false");
                setSortKey("updated_desc");
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading applications...
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Briefcase className="h-5 w-5" />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-slate-900">
            {search || statusFilter !== "all" || resumeFilter !== "all" || roundFilter !== "all" || upcomingOnly || archivedView === "true"
              ? "No matching applications"
              : "No applications yet"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {search || statusFilter !== "all" || resumeFilter !== "all" || roundFilter !== "all" || upcomingOnly || archivedView === "true"
              ? "Try adjusting your search or filter settings."
              : "Add your first campus placement application to start tracking."}
          </p>
          {!search && statusFilter === "all" && resumeFilter === "all" && roundFilter === "all" && !upcomingOnly && archivedView === "false" && (
            <button
              type="button"
              onClick={() => {
                setEditingApp(null);
                setFormOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              <span>Add Application</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {applications.map((app) => {
            const isArchived = Boolean(app.archivedAt);
            const busy = actionBusyId === app._id;

            return (
              <article
                key={app._id}
                className={`flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border bg-white p-5 transition-colors ${
                  isArchived ? "border-slate-200 bg-slate-50/60" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/applications/${app._id}`}
                        className="block truncate text-base font-semibold text-slate-900 hover:underline"
                      >
                        {app.companyName}
                      </Link>
                      <p className="mt-0.5 truncate text-sm text-slate-600">
                        {app.jobRole}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                      {isArchived && (
                        <span className="rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          Archived
                        </span>
                      )}
                      <StatusBadge status={app.status} />
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 text-xs text-slate-500">
                    <div>
                      <dt className="font-medium text-slate-400">Applied</dt>
                      <dd className="mt-0.5 text-slate-700">
                        {formatDate(app.applicationDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-slate-400">Package</dt>
                      <dd className="mt-0.5 truncate text-slate-700">
                        {app.package || "—"}
                      </dd>
                    </div>
                  </dl>

                  {app.resume?.name && (
                    <div className="mt-2.5 text-xs text-slate-500">
                      <span className="font-medium text-slate-400">Resume: </span>
                      <span className="text-slate-700">
                        {app.resume.name}
                        {app.resume.archivedAt ? " (Archived)" : ""}
                      </span>
                    </div>
                  )}

                  <div className="mt-3 pt-2 border-t border-slate-100">
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-slate-400">
                        Rounds ({app.rounds?.length || 0})
                        {app.currentRound ? (
                          <span className="ml-1.5 text-slate-600">
                            · Current: {app.currentRound.name}
                          </span>
                        ) : null}
                      </span>
                      {app.hasUpcomingEvent && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200">
                          <CalendarClock className="h-3 w-3" />
                          Upcoming
                        </span>
                      )}
                    </div>
                    <RoundTimeline
                      rounds={app.rounds || []}
                      compact
                      onSelectRound={() => router.push(`/applications/${app._id}`)}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/applications/${app._id}`}
                      className="text-sm font-medium text-slate-900 hover:underline"
                    >
                      View details
                    </Link>
                    {app.jobLink && (
                      <a
                        href={app.jobLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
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
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleArchive(app)}
                      title={isArchived ? "Restore application" : "Archive application"}
                      aria-label={
                        isArchived
                          ? `Restore ${app.companyName}`
                          : `Archive ${app.companyName}`
                      }
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                    >
                      {isArchived ? (
                        <ArchiveRestore className="h-4 w-4" />
                      ) : (
                        <Archive className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(app)}
                      title="Delete application"
                      aria-label={`Delete ${app.companyName}`}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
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
