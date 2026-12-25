"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  ROUND_MODES,
  ROUND_PRESETS,
  ROUND_RESULTS,
  ROUND_STATUSES,
  toDateTimeLocalValue,
} from "@/lib/constants";

const EMPTY_ROUND = {
  name: "",
  status: "Not Started",
  result: "Pending",
  scheduledAt: "",
  mode: "Not Set",
  locationOrMeetingLink: "",
  instructions: "",
};

export default function RoundFormModal({
  open,
  applicationId,
  initialRound = null,
  onClose,
  onSaved,
}) {
  const isEditing = Boolean(initialRound?._id);
  const [form, setForm] = useState(EMPTY_ROUND);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (initialRound) {
      setForm({
        name: initialRound.name || "",
        status: initialRound.status || "Not Started",
        result: initialRound.result || "Pending",
        scheduledAt: toDateTimeLocalValue(initialRound.scheduledAt),
        mode: initialRound.mode || "Not Set",
        locationOrMeetingLink: initialRound.locationOrMeetingLink || "",
        instructions: initialRound.instructions || "",
      });
    } else {
      setForm(EMPTY_ROUND);
    }
  }, [open, initialRound]);

  if (!open) return null;

  const updateField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const name = form.name.trim();
    if (!name) {
      setError("Round name is required.");
      return;
    }

    setSubmitting(true);
    try {
      const url = isEditing
        ? `/api/rounds/${initialRound._id}`
        : `/api/applications/${applicationId}/rounds`;
      const method = isEditing ? "PATCH" : "POST";

      const payload = {
        name,
        status: form.status,
        result: form.result,
        scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null,
        mode: form.mode,
        locationOrMeetingLink: form.locationOrMeetingLink.trim(),
        instructions: form.instructions.trim(),
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save round.");
        return;
      }

      onSaved?.(data.round);
      onClose?.();
    } catch (err) {
      setError(err.message || "Network error while saving round.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="round-form-title"
        className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-xl border border-slate-200 bg-white shadow-lg"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="round-form-title" className="text-base font-semibold text-slate-900">
            {isEditing ? "Edit Hiring Round" : "Add Hiring Round"}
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

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto px-5 py-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="roundName" className="mb-1 block text-sm font-medium text-slate-700">
              Round Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="roundName"
              type="text"
              required
              value={form.name}
              onChange={updateField("name")}
              placeholder="e.g. Technical Interview Round 1"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ROUND_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, name: preset }))}
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                    form.name === preset
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="roundStatus" className="mb-1 block text-sm font-medium text-slate-700">
                Progress Status
              </label>
              <select
                id="roundStatus"
                value={form.status}
                onChange={updateField("status")}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              >
                {ROUND_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="roundResult" className="mb-1 block text-sm font-medium text-slate-700">
                Result
              </label>
              <select
                id="roundResult"
                value={form.result}
                onChange={updateField("result")}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              >
                {ROUND_RESULTS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="roundScheduledAt" className="mb-1 block text-sm font-medium text-slate-700">
                Date & Time <span className="text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="roundScheduledAt"
                type="datetime-local"
                value={form.scheduledAt}
                onChange={updateField("scheduledAt")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="roundMode" className="mb-1 block text-sm font-medium text-slate-700">
                Mode
              </label>
              <select
                id="roundMode"
                value={form.mode}
                onChange={updateField("mode")}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              >
                {ROUND_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="roundLocation"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Location or Meeting Link{" "}
              <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="roundLocation"
              type="text"
              value={form.locationOrMeetingLink}
              onChange={updateField("locationOrMeetingLink")}
              placeholder="e.g. https://meet.google.com/... or Placement Hall B"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="roundInstructions"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Instructions / Notes{" "}
              <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="roundInstructions"
              rows={3}
              value={form.instructions}
              onChange={updateField("instructions")}
              placeholder="Topics to prepare, duration, proctoring rules, interviewer notes..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
          </div>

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
              {submitting
                ? isEditing
                  ? "Saving..."
                  : "Adding..."
                : isEditing
                  ? "Save Round"
                  : "Add Round"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
