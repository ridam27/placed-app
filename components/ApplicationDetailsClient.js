"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Pencil,
  Archive,
  ArchiveRestore,
  Trash2,
  ExternalLink,
  Link2,
  Calendar,
  IndianRupee,
  FileText,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import ApplicationFormModal from "@/components/ApplicationFormModal";
import ConfirmModal from "@/components/ConfirmModal";
import RoundsSection from "@/components/RoundsSection";
import ApplicationExtras from "@/components/ApplicationExtras";
import {
  formatDate,
  getCompanyAvatarStyle,
  getCompanyMonogram,
} from "@/lib/constants";

export default function ApplicationDetailsClient({ id }) {
  const router = useRouter();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadApplication = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/applications/${id}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Application not found.");
        setApplication(null);
        return;
      }
      setApplication(data.application);
    } catch (err) {
      setError(err.message || "Network error while loading application.");
      setApplication(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadApplication();
  }, [loadApplication]);

  const handleToggleArchive = async () => {
    if (!application) return;
    setBusy(true);
    setError("");
    try {
      const isArchived = Boolean(application.archivedAt);
      const res = await fetch(`/api/applications/${application._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archivedAt: isArchived ? null : true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update archive status.");
        return;
      }
      setApplication(data.application);
      window.dispatchEvent(new Event("placed:reminders-updated"));
    } catch (err) {
      setError(err.message || "Network error while updating application.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!application) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/applications/${application._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete application.");
        setBusy(false);
        return;
      }
      router.push("/applications");
    } catch (err) {
      setError(err.message || "Network error while deleting application.");
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-[#e9e4da]" />
        <div className="card-surface h-64 animate-pulse bg-white/80" />
        <div className="card-surface h-56 animate-pulse bg-white/80" />
      </div>
    );
  }

  if (!application) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          href="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5c574f] hover:text-[#141210]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Applications</span>
        </Link>
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error || "Application not found."}</span>
        </div>
      </div>
    );
  }

  const isArchived = Boolean(application.archivedAt);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top Action Bar */}
      <div className="animate-rise flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/applications"
          className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-sm font-medium text-[#5c574f] transition-colors hover:bg-[#eae5db] hover:text-[#141210]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Applications</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/extract?applicationId=${application._id}`}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            <span>AI Extract</span>
          </Link>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            disabled={busy}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium disabled:opacity-60"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={handleToggleArchive}
            disabled={busy}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium disabled:opacity-60"
          >
            {isArchived ? (
              <>
                <ArchiveRestore className="h-3.5 w-3.5" />
                <span>Restore</span>
              </>
            ) : (
              <>
                <Archive className="h-3.5 w-3.5" />
                <span>Archive</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Hero Summary Card */}
      <section
        style={{ animationDelay: "40ms" }}
        className="card-surface animate-rise p-6 sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ece8df] pb-5">
          <div className="flex min-w-0 items-start gap-4">
            <span
              className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border font-display text-base font-semibold ${getCompanyAvatarStyle(
                application.companyName
              )}`}
            >
              {getCompanyMonogram(application.companyName)}
            </span>
            <div className="min-w-0">
              <h1 className="break-words font-display text-2xl font-semibold tracking-tight text-[#141210] sm:text-3xl">
                {application.companyName}
              </h1>
              <p className="mt-1 break-words text-sm text-[#5c574f] sm:text-base">
                {application.jobRole}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isArchived && (
              <span className="rounded-full border border-stone-300 bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-600">
                Archived
              </span>
            )}
            <StatusBadge status={application.status} />
          </div>
        </div>

        {/* Metadata Grid */}
        <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#f0ece3] bg-[#faf8f4] p-3.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#8a8377]">
              <Calendar className="h-3.5 w-3.5" />
              <span>Applied</span>
            </dt>
            <dd className="mt-1.5 font-mono-num text-sm font-medium text-[#141210]">
              {formatDate(application.applicationDate)}
            </dd>
          </div>

          <div className="rounded-xl border border-[#f0ece3] bg-[#faf8f4] p-3.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#8a8377]">
              <IndianRupee className="h-3.5 w-3.5" />
              <span>Package</span>
            </dt>
            <dd className="mt-1.5 min-w-0 break-words font-mono-num text-xs font-medium leading-relaxed text-[#141210]">
              {application.package || "Not specified"}
            </dd>
          </div>

          <div className="rounded-xl border border-[#f0ece3] bg-[#faf8f4] p-3.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#8a8377]">
              <FileText className="h-3.5 w-3.5" />
              <span>Resume</span>
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-[#141210]">
              {application.resume ? (
                <Link href="/resumes" className="hover:underline">
                  {application.resume.name}
                  {application.resume.archivedAt && (
                    <span className="ml-1.5 text-xs font-normal text-[#8a8377]">
                      (Archived)
                    </span>
                  )}
                </Link>
              ) : (
                <span className="text-[#8a8377]">Not selected</span>
              )}
            </dd>
          </div>

          <div className="rounded-xl border border-[#f0ece3] bg-[#faf8f4] p-3.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#8a8377]">
              <Link2 className="h-3.5 w-3.5" />
              <span>Job Link</span>
            </dt>
            <dd className="mt-1.5 text-sm font-medium">
              {application.jobLink ? (
                <a
                  href={application.jobLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-800 hover:underline"
                >
                  <span>Open posting</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span className="text-[#8a8377]">Not added</span>
              )}
            </dd>
          </div>
        </dl>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#8a8377]">
              Job Description
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#3a352f]">
              {application.jobDescription || "No job description added."}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#8a8377]">
              Additional Information
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#3a352f]">
              {application.additionalInfo || "No additional notes added."}
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-[#ece8df] pt-4 font-mono-num text-[11px] text-[#8a8377]">
          Created {formatDate(application.createdAt)} · Last updated{" "}
          {formatDate(application.updatedAt)}
        </div>
      </section>

      <RoundsSection applicationId={application._id} />

      <ApplicationExtras applicationId={application._id} />

      <ApplicationFormModal
        open={editOpen}
        initialData={application}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setApplication(updated);
          window.dispatchEvent(new Event("placed:reminders-updated"));
        }}
      />

      <ConfirmModal
        open={deleteOpen}
        title="Delete application?"
        description={`Permanently delete ${application.companyName} — ${application.jobRole}? This cannot be undone.`}
        confirmLabel="Delete"
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
