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
        scheduledAt: form.scheduledAt
          ? new Date(form.scheduledAt).toISOString()
          : null,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/45 p-4 backdrop-blur-[3px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="round-form-title"
        className="animate-modal flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl border border-[#e4e0d8] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#ece8df] px-6 py-4">
          <h2
            id="round-form-title"
            className="font-display text-lg font-semibold tracking-tight text-[#141210]"
          >
            {isEditing ? "Edit Hiring Round" : "Add Hiring Round"}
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

          <div>
            <label
              htmlFor="roundName"
              className="mb-1.5 block text-xs font-medium text-[#443f38]"
            >
              Round Name <span className="text-rose-600">*</span>
            </label>
            <input
              id="roundName"
              type="text"
              required
              value={form.name}
              onChange={updateField("name")}
              placeholder="e.g. Technical Interview Round 1"
              className="field-input w-full rounded-xl px-3 py-2 text-sm"
            />
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {ROUND_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, name: preset }))}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
                    form.name === preset
                      ? "border-[#141210] bg-[#141210] text-[#faf8f4]"
                      : "border-[#e4e0d8] bg-[#faf8f4] text-[#5c574f] hover:border-[#cbc4b6] hover:text-[#141210]"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="roundStatus"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Progress Status
              </label>
              <select
                id="roundStatus"
                value={form.status}
                onChange={updateField("status")}
                className="field-input w-full rounded-xl px-3 py-2 text-sm"
              >
                {ROUND_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="roundResult"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Result
              </label>
              <select
                id="roundResult"
                value={form.result}
                onChange={updateField("result")}
                className="field-input w-full rounded-xl px-3 py-2 text-sm"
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
              <label
                htmlFor="roundScheduledAt"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Date & Time{" "}
                <span className="font-normal text-[#8a8377]">(optional)</span>
              </label>
              <input
                id="roundScheduledAt"
                type="datetime-local"
                value={form.scheduledAt}
                onChange={updateField("scheduledAt")}
                className="field-input w-full rounded-xl px-3 py-2 font-mono-num text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="roundMode"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Mode
              </label>
              <select
                id="roundMode"
                value={form.mode}
                onChange={updateField("mode")}
                className="field-input w-full rounded-xl px-3 py-2 text-sm"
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
              className="mb-1.5 block text-xs font-medium text-[#443f38]"
            >
              Location or Meeting Link{" "}
              <span className="font-normal text-[#8a8377]">(optional)</span>
            </label>
            <input
              id="roundLocation"
              type="text"
              value={form.locationOrMeetingLink}
              onChange={updateField("locationOrMeetingLink")}
              placeholder="e.g. https://meet.google.com/... or Placement Hall B"
              className="field-input w-full rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="roundInstructions"
              className="mb-1.5 block text-xs font-medium text-[#443f38]"
            >
              Instructions / Notes{" "}
              <span className="font-normal text-[#8a8377]">(optional)</span>
            </label>
            <textarea
              id="roundInstructions"
              rows={3}
              value={form.instructions}
              onChange={updateField("instructions")}
              placeholder="Topics to prepare, duration, proctoring rules, interviewer notes..."
              className="field-input w-full rounded-xl px-3 py-2 text-sm"
            />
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
