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
  ArrowUpRight,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/45 p-4 backdrop-blur-[3px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-form-title"
        className="animate-modal w-full max-w-md rounded-2xl border border-[#e4e0d8] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#ece8df] px-6 py-4">
          <h2
            id="resume-form-title"
            className="font-display text-lg font-semibold tracking-tight text-[#141210]"
          >
            {isEditing ? "Edit Resume Name" : "Add Resume Name"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#8a8377] transition-colors hover:bg-[#f2efe8] hover:text-[#141210]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="resumeName"
              className="mb-1.5 block text-xs font-medium text-[#443f38]"
            >
              Resume Name <span className="text-rose-600">*</span>
            </label>
            <input
              id="resumeName"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Resume V1 — General"
              className="field-input w-full rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="resumeDescription"
              className="mb-1.5 block text-xs font-medium text-[#443f38]"
            >
              Description{" "}
              <span className="font-normal text-[#8a8377]">(optional)</span>
            </label>
            <textarea
              id="resumeDescription"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Focused on AI/ML projects and Python"
              className="field-input w-full rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <p className="text-xs text-[#8a8377]">
            Labels only — no PDF or resume file is uploaded or stored.
          </p>

          <div className="flex justify-end gap-2.5 border-t border-[#ece8df] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="btn-secondary rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-60"
            >
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Add Resume Name"}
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
      <header className="animate-rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8377]">
            Versions · Labels Only
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#141210]">
            Resume Library
          </h1>
          <p className="mt-1 text-sm text-[#5c574f]">
            Organize resume version names used across applications — no files stored.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingResume(null);
            setFormOpen(true);
          }}
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium"
        >
          <Plus className="h-4 w-4" />
          <span>Add Resume Name</span>
        </button>
      </header>

      <div
        style={{ animationDelay: "60ms" }}
        className="card-surface animate-rise flex flex-wrap items-center justify-between gap-3 px-4 py-3"
      >
        <span className="text-xs text-[#5c574f]">
          Referenced resumes cannot be deleted — archive them to preserve application links.
        </span>
        <select
          id="resumeArchivedFilter"
          name="archived"
          value={archivedView}
          onChange={(e) => setArchivedView(e.target.value)}
          aria-label="Filter archived resumes"
          className="field-input rounded-xl px-3 py-1.5 text-sm"
        >
          <option value="false">Active Only</option>
          <option value="true">Archived Only</option>
          <option value="all">All (incl. Archived)</option>
        </select>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="card-surface h-32 animate-pulse bg-white/80"
            />
          ))}
        </div>
      ) : resumes.length === 0 ? (
        <div className="card-surface border-dashed border-[#d4cec2] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e4e0d8] bg-[#faf8f4] text-[#8a8377]">
            <FileText className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-base font-semibold text-[#141210]">
            {archivedView === "true"
              ? "No archived resume names"
              : "No resume names yet"}
          </h2>
          <p className="mt-1 text-sm text-[#5c574f]">
            {archivedView === "true"
              ? "Archived resume labels will appear here."
              : 'Add labels like "Resume V1 — General" or "Resume V2 — AI/ML" to link with applications.'}
          </p>
          {archivedView === "false" && (
            <button
              type="button"
              onClick={() => {
                setEditingResume(null);
                setFormOpen(true);
              }}
              className="btn-primary mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium"
            >
              <Plus className="h-4 w-4" />
              <span>Add Resume Name</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {resumes.map((resume, idx) => {
            const isArchived = Boolean(resume.archivedAt);
            const busy = busyId === resume._id;

            return (
              <article
                key={resume._id}
                style={{ animationDelay: `${Math.min(idx, 6) * 40}ms` }}
                className={`card-surface card-interactive animate-rise flex flex-col justify-between p-5 ${
                  isArchived ? "bg-[#faf8f4]/80" : "bg-white"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e4e0d8] bg-[#faf8f4] text-[#5c574f]">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="min-w-0 break-words font-display text-base font-semibold text-[#141210]">
                        {resume.name}
                      </h2>
                      {isArchived && (
                        <span className="shrink-0 rounded-full border border-stone-300 bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                          Archived
                        </span>
                      )}
                    </div>
                    {resume.description ? (
                      <p className="mt-1 text-xs leading-relaxed text-[#5c574f]">
                        {resume.description}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-[#8a8377]">
                        No description
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#f0ece3] pt-3">
                  <div className="text-xs text-[#8a8377]">
                    {resume.usageCount > 0 ? (
                      <Link
                        href={`/applications?resumeId=${resume._id}`}
                        className="group inline-flex items-center gap-1 font-medium text-[#141210] hover:underline"
                      >
                        <span>
                          Used in{" "}
                          <span className="font-mono-num">
                            {resume.usageCount}
                          </span>{" "}
                          application{resume.usageCount === 1 ? "" : "s"}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                    ) : (
                      <span className="font-mono-num text-[11px]">
                        Unused · {formatDate(resume.createdAt)}
                      </span>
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
                      className="rounded-lg p-1.5 text-[#5c574f] transition-colors hover:bg-[#f2efe8] hover:text-[#141210]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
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
                      onClick={() => handleDeleteClick(resume)}
                      title={
                        resume.usageCount > 0
                          ? "Used by applications — archive instead"
                          : "Delete resume name"
                      }
                      aria-label={`Delete ${resume.name}`}
                      className={`rounded-lg p-1.5 transition-colors ${
                        resume.usageCount > 0
                          ? "text-[#ccc5b8] hover:bg-[#f2efe8] hover:text-[#8a8377]"
                          : "text-[#5c574f] hover:bg-rose-50 hover:text-rose-700"
                      }`}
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
