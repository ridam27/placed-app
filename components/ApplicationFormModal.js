"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  APPLICATION_STATUSES,
  isValidHttpUrl,
  toDateInputValue,
} from "@/lib/constants";

const EMPTY_FORM = {
  companyName: "",
  jobRole: "",
  package: "",
  applicationDate: "",
  status: "Applied",
  resumeId: "",
  jobLink: "",
  jobDescription: "",
  additionalInfo: "",
};

export default function ApplicationFormModal({
  open,
  initialData = null,
  onClose,
  onSaved,
}) {
  const isEditing = Boolean(initialData?._id);
  const [form, setForm] = useState(EMPTY_FORM);
  const [resumes, setResumes] = useState([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/resumes?archived=all", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && Array.isArray(data.resumes)) {
          setResumes(data.resumes);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (initialData) {
      setForm({
        companyName: initialData.companyName || "",
        jobRole: initialData.jobRole || "",
        package: initialData.package || "",
        applicationDate: toDateInputValue(initialData.applicationDate),
        status: initialData.status || "Applied",
        resumeId: initialData.resumeId ? String(initialData.resumeId) : "",
        jobLink: initialData.jobLink || "",
        jobDescription: initialData.jobDescription || "",
        additionalInfo: initialData.additionalInfo || "",
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        applicationDate: toDateInputValue(new Date()),
      });
    }
  }, [open, initialData]);

  if (!open) return null;

  const updateField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const companyName = form.companyName.trim();
    const jobRole = form.jobRole.trim();
    const jobLink = form.jobLink.trim();

    if (!companyName) {
      setError("Company name is required.");
      return;
    }
    if (!jobRole) {
      setError("Job role is required.");
      return;
    }
    if (jobLink && !isValidHttpUrl(jobLink)) {
      setError("Job link must start with http:// or https://");
      return;
    }

    setSubmitting(true);
    try {
      const url = isEditing
        ? `/api/applications/${initialData._id}`
        : "/api/applications";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          jobRole,
          package: form.package.trim(),
          applicationDate: form.applicationDate || new Date().toISOString(),
          status: form.status,
          resumeId: form.resumeId || null,
          jobLink,
          jobDescription: form.jobDescription.trim(),
          additionalInfo: form.additionalInfo.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save application.");
        return;
      }

      onSaved?.(data.application);
      onClose?.();
    } catch (err) {
      setError(err.message || "Network error while saving application.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/45 p-4 backdrop-blur-[3px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-form-title"
        className="animate-modal flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#e4e0d8] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#ece8df] px-6 py-4">
          <h2
            id="app-form-title"
            className="font-display text-lg font-semibold tracking-tight text-[#141210]"
          >
            {isEditing ? "Edit Application" : "Add New Application"}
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

        <form
          onSubmit={handleSubmit}
          className="space-y-4 overflow-y-auto px-6 py-5"
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="companyName"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Company Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="companyName"
                type="text"
                required
                value={form.companyName}
                onChange={updateField("companyName")}
                placeholder="e.g. Google"
                className="field-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="jobRole"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Job Role <span className="text-rose-600">*</span>
              </label>
              <input
                id="jobRole"
                type="text"
                required
                value={form.jobRole}
                onChange={updateField("jobRole")}
                placeholder="e.g. Software Engineer Intern"
                className="field-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="status"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Status
              </label>
              <select
                id="status"
                value={form.status}
                onChange={updateField("status")}
                className="field-input w-full rounded-xl px-3 py-2 text-sm"
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="applicationDate"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Application Date
              </label>
              <input
                id="applicationDate"
                type="date"
                value={form.applicationDate}
                onChange={updateField("applicationDate")}
                className="field-input w-full rounded-xl px-3 py-2 font-mono-num text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="package"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Package{" "}
                <span className="font-normal text-[#8a8377]">(optional)</span>
              </label>
              <input
                id="package"
                type="text"
                value={form.package}
                onChange={updateField("package")}
                placeholder="e.g. 12 LPA or ₹50k/mo"
                className="field-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="jobLink"
              className="mb-1.5 block text-xs font-medium text-[#443f38]"
            >
              Job Link{" "}
              <span className="font-normal text-[#8a8377]">(optional)</span>
            </label>
            <input
              id="jobLink"
              type="url"
              value={form.jobLink}
              onChange={updateField("jobLink")}
              placeholder="https://careers.example.com/job/123"
              className="field-input w-full rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="jobDescription"
              className="mb-1.5 block text-xs font-medium text-[#443f38]"
            >
              Job Description{" "}
              <span className="font-normal text-[#8a8377]">(optional)</span>
            </label>
            <textarea
              id="jobDescription"
              rows={3}
              value={form.jobDescription}
              onChange={updateField("jobDescription")}
              placeholder="Key responsibilities, skills, or notes from the job posting..."
              className="field-input w-full rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="additionalInfo"
              className="mb-1.5 block text-xs font-medium text-[#443f38]"
            >
              Additional Information{" "}
              <span className="font-normal text-[#8a8377]">(optional)</span>
            </label>
            <textarea
              id="additionalInfo"
              rows={2}
              value={form.additionalInfo}
              onChange={updateField("additionalInfo")}
              placeholder="Location, referral details, bond terms, campus drive notes..."
              className="field-input w-full rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="resumeId"
              className="mb-1.5 block text-xs font-medium text-[#443f38]"
            >
              Resume Name{" "}
              <span className="font-normal text-[#8a8377]">
                (optional, label only)
              </span>
            </label>
            <select
              id="resumeId"
              value={form.resumeId}
              onChange={updateField("resumeId")}
              className="field-input w-full rounded-xl px-3 py-2 text-sm"
            >
              <option value="">None (optional)</option>
              {resumes
                .filter((r) => !r.archivedAt || r._id === form.resumeId)
                .map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
                    {r.archivedAt ? " (Archived)" : ""}
                  </option>
                ))}
            </select>
          </div>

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
                ? isEditing
                  ? "Saving..."
                  : "Creating..."
                : isEditing
                  ? "Save Changes"
                  : "Add Application"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
