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
import { formatDate } from "@/lib/constants";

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
      <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading application details...
      </div>
    );
  }

  if (!application) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          href="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Applications</span>
        </Link>
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error || "Application not found."}</span>
        </div>
      </div>
    );
  }

  const isArchived = Boolean(application.archivedAt);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Applications</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/extract?applicationId=${application._id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Sparkles className="h-4 w-4" />
            <span>AI Extract</span>
          </Link>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <Pencil className="h-4 w-4" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={handleToggleArchive}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {isArchived ? (
              <>
                <ArchiveRestore className="h-4 w-4" />
                <span>Restore</span>
              </>
            ) : (
              <>
                <Archive className="h-4 w-4" />
                <span>Archive</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-semibold tracking-tight text-slate-900">
              {application.companyName}
            </h1>
            <p className="mt-1 break-words text-base text-slate-600">{application.jobRole}</p>
          </div>
          <div className="flex items-center gap-2">
            {isArchived && (
              <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                Archived
              </span>
            )}
            <StatusBadge status={application.status} />
          </div>
        </div>

        <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              <span>Application Date</span>
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {formatDate(application.applicationDate)}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <IndianRupee className="h-3.5 w-3.5" />
              <span>Package</span>
            </dt>
            <dd className="mt-1 min-w-0 break-words text-sm font-medium text-slate-900">
              {application.package || "Not specified"}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <FileText className="h-3.5 w-3.5" />
              <span>Resume Name</span>
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {application.resume ? (
                <Link href="/resumes" className="hover:underline">
                  {application.resume.name}
                  {application.resume.archivedAt && (
                    <span className="ml-1.5 text-xs font-normal text-slate-500">
                      (Archived)
                    </span>
                  )}
                </Link>
              ) : (
                <span className="text-slate-400">Not selected</span>
              )}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Link2 className="h-3.5 w-3.5" />
              <span>Job Link</span>
            </dt>
            <dd className="mt-1 text-sm font-medium">
              {application.jobLink ? (
                <a
                  href={application.jobLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-700 hover:underline"
                >
                  <span>Open posting</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span className="text-slate-400">Not added</span>
              )}
            </dd>
          </div>
        </dl>

        <div className="mt-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Job Description</h2>
            <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-600">
              {application.jobDescription || "No job description added."}
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900">Additional Information</h2>
            <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-600">
              {application.additionalInfo || "No additional notes added."}
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-400">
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
