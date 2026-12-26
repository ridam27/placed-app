"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  FileText,
  Pencil,
  Archive,
  ArchiveRestore,
  Trash2,
  AlertCircle,
  X,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal";
import { formatDate } from "@/lib/constants";

function ResumeFormModal({ open, initialData, onClose, onSaved }) {
  const isEditing = Boolean(initialData?._id);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setName(initialData?.name || "");
    setDescription(initialData?.description || "");
  }, [open, initialData]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Resume name is required.");
      return;
    }

    setSubmitting(true);
    try {
      const url = isEditing ? `/api/resumes/${initialData._id}` : "/api/resumes";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          description: description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save resume name.");
        return;
      }

      onSaved?.(data.resume);
      onClose?.();
    } catch (err) {
      setError(err.message || "Network error while saving resume name.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-form-title"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-lg"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="resume-form-title" className="text-base font-semibold text-slate-900">
            {isEditing ? "Edit Resume Name" : "Add Resume Name"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="resumeName" className="mb-1 block text-sm font-medium text-slate-700">
              Resume Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="resumeName"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Resume V1 — General"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="resumeDescription"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Description <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="resumeDescription"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Focused on AI/ML projects and Python"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <p className="text-xs text-slate-500">
            Labels only — no PDF or resume file is uploaded or stored.
          </p>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Add Resume Name"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ResumesClient() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [archivedView, setArchivedView] = useState("false");

  const [formOpen, setFormOpen] = useState(false);
  const [editingResume, setEditingResume] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadResumes = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/resumes?archived=${archivedView}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load resumes.");
        setResumes([]);
        return;
      }
      setResumes(data.resumes || []);
    } catch (err) {
      setError(err.message || "Network error while loading resumes.");
      setResumes([]);
    } finally {
      setLoading(false);
    }
  }, [archivedView]);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  const handleToggleArchive = async (resume) => {
    setBusyId(resume._id);
    setError("");
    try {
      const isArchived = Boolean(resume.archivedAt);
      const res = await fetch(`/api/resumes/${resume._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archivedAt: isArchived ? null : true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update resume.");
        return;
      }
      await loadResumes();
    } catch (err) {
      setError(err.message || "Network error while updating resume.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteClick = (resume) => {
    if (resume.usageCount > 0) {
      setError(
        `"${resume.name}" is referenced by ${resume.usageCount} application${
          resume.usageCount === 1 ? "" : "s"
        }. Archive it instead so existing records keep their reference.`
      );
      return;
    }
    setDeleteTarget(resume);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/resumes/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete resume.");
        setDeleteTarget(null);
        return;
      }
      setDeleteTarget(null);
      await loadResumes();
    } catch (err) {
      setError(err.message || "Network error while deleting resume.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Resume Library
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track resume version labels only — no resume files are uploaded or stored.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingResume(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          <span>Add Resume Name</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <span className="text-xs text-slate-500">
          Referenced resumes cannot be deleted — archive them to preserve application links.
        </span>
        <select
          id="resumeArchivedFilter"
          name="archived"
          value={archivedView}
          onChange={(e) => setArchivedView(e.target.value)}
          aria-label="Filter archived resumes"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-slate-900"
        >
          <option value="false">Active Only</option>
          <option value="true">Archived Only</option>
          <option value="all">All (incl. Archived)</option>
        </select>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading resume names...
        </div>
      ) : resumes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <FileText className="h-5 w-5" />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-slate-900">
            {archivedView === "true" ? "No archived resume names" : "No resume names yet"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {archivedView === "true"
              ? "Archived resume labels will appear here."
              : "Add labels like \"Resume V1 — General\" or \"Resume V2 — AI/ML\" to link with applications."}
          </p>
          {archivedView === "false" && (
            <button
              type="button"
              onClick={() => {
                setEditingResume(null);
                setFormOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              <span>Add Resume Name</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {resumes.map((resume) => {
            const isArchived = Boolean(resume.archivedAt);
            const busy = busyId === resume._id;

            return (
              <article
                key={resume._id}
                className={`flex flex-col justify-between rounded-xl border p-5 ${
                  isArchived
                    ? "border-slate-200 bg-slate-50/70"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="min-w-0 break-words text-base font-semibold text-slate-900">
                      {resume.name}
                    </h2>
                    {isArchived && (
                      <span className="shrink-0 rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        Archived
                      </span>
                    )}
                  </div>
                  {resume.description ? (
                    <p className="mt-1 text-sm text-slate-600">{resume.description}</p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-400">No description</p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="text-xs text-slate-500">
                    {resume.usageCount > 0 ? (
                      <Link
                        href={`/applications?resumeId=${resume._id}`}
                        className="font-medium text-slate-900 hover:underline"
                      >
                        Used in {resume.usageCount} application
                        {resume.usageCount === 1 ? "" : "s"}
                      </Link>
                    ) : (
                      <span>Unused · Added {formatDate(resume.createdAt)}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingResume(resume);
                        setFormOpen(true);
                      }}
                      title="Edit resume name"
                      aria-label={`Edit ${resume.name}`}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleArchive(resume)}
                      title={isArchived ? "Restore resume" : "Archive resume"}
                      aria-label={
                        isArchived
                          ? `Restore ${resume.name}`
                          : `Archive ${resume.name}`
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
                      onClick={() => handleDeleteClick(resume)}
                      title={
                        resume.usageCount > 0
                          ? "Used by applications — archive instead"
                          : "Delete resume name"
                      }
                      aria-label={`Delete ${resume.name}`}
                      className={`rounded-md p-1.5 ${
                        resume.usageCount > 0
                          ? "text-slate-300 hover:bg-slate-100 hover:text-slate-500"
                          : "text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      }`}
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

      <ResumeFormModal
        open={formOpen}
        initialData={editingResume}
        onClose={() => {
          setFormOpen(false);
          setEditingResume(null);
        }}
        onSaved={loadResumes}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete resume name?"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}"? No applications reference this resume.`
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
