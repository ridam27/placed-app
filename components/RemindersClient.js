"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Bell,
  BellRing,
  CheckCircle2,
  Trash2,
  AlertCircle,
  X,
  CalendarClock,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal";
import { formatDateTime } from "@/lib/constants";

const OFFSET_LABELS = {
  "15m": "15 min before",
  "1h": "1 hour before",
  "1d": "1 day before",
  custom: "Custom",
  auto_day_before: "Auto · 1 day before",
  auto_same_day: "Auto · On the day",
};

function ReminderFormModal({ open, applications, onClose }) {
  const [applicationId, setApplicationId] = useState("");
  const [roundId, setRoundId] = useState("");
  const [title, setTitle] = useState("");
  const [eventAt, setEventAt] = useState("");
  const [offsetType, setOffsetType] = useState("1h");
  const [customRemindAt, setCustomRemindAt] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setApplicationId(applications[0]?._id || "");
    setRoundId("");
    setTitle("");
    setEventAt("");
    setOffsetType("1h");
    setCustomRemindAt("");
  }, [open, applications]);

  const selectedApp = useMemo(
    () => applications.find((a) => a._id === applicationId) || null,
    [applications, applicationId]
  );

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!applicationId) {
      setError("Select an application.");
      return;
    }
    if (!title.trim()) {
      setError("Reminder title is required.");
      return;
    }
    if (!eventAt) {
      setError("Event date and time are required.");
      return;
    }
    if (offsetType === "custom" && !customRemindAt) {
      setError("Pick a custom reminder date and time.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId,
          roundId: roundId || null,
          title: title.trim(),
          eventAt: new Date(eventAt).toISOString(),
          offsetType,
          remindAt:
            offsetType === "custom"
              ? new Date(customRemindAt).toISOString()
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create reminder.");
        return;
      }

      window.dispatchEvent(new Event("placed:reminders-updated"));
      onClose?.();
    } catch (err) {
      setError(err.message || "Network error while creating reminder.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/45 p-4 backdrop-blur-[3px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reminder-form-title"
        className="animate-modal w-full max-w-lg rounded-2xl border border-[#e4e0d8] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#ece8df] px-6 py-4">
          <h2
            id="reminder-form-title"
            className="font-display text-lg font-semibold tracking-tight text-[#141210]"
          >
            Add Reminder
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
              htmlFor="remApp"
              className="mb-1.5 block text-xs font-medium text-[#443f38]"
            >
              Application <span className="text-rose-600">*</span>
            </label>
            <select
              id="remApp"
              value={applicationId}
              onChange={(e) => {
                setApplicationId(e.target.value);
                setRoundId("");
              }}
              className="field-input w-full rounded-xl px-3 py-2 text-sm"
            >
              <option value="">Select an application...</option>
              {applications.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.companyName} — {a.jobRole}
                </option>
              ))}
            </select>
          </div>

          {selectedApp?.rounds?.length > 0 && (
            <div>
              <label
                htmlFor="remRound"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Related Round{" "}
                <span className="font-normal text-[#8a8377]">(optional)</span>
              </label>
              <select
                id="remRound"
                value={roundId}
                onChange={(e) => setRoundId(e.target.value)}
                className="field-input w-full rounded-xl px-3 py-2 text-sm"
              >
                <option value="">None</option>
                {selectedApp.rounds.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="remTitle"
              className="mb-1.5 block text-xs font-medium text-[#443f38]"
            >
              Title <span className="text-rose-600">*</span>
            </label>
            <input
              id="remTitle"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Revise DSA graphs before assessment"
              className="field-input w-full rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="remEventAt"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Event Date & Time <span className="text-rose-600">*</span>
              </label>
              <input
                id="remEventAt"
                type="datetime-local"
                required
                value={eventAt}
                onChange={(e) => setEventAt(e.target.value)}
                className="field-input w-full rounded-xl px-3 py-2 font-mono-num text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="remOffset"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Notify Me
              </label>
              <select
                id="remOffset"
                value={offsetType}
                onChange={(e) => setOffsetType(e.target.value)}
                className="field-input w-full rounded-xl px-3 py-2 text-sm"
              >
                <option value="15m">15 minutes before</option>
                <option value="1h">1 hour before</option>
                <option value="1d">1 day before</option>
                <option value="custom">Custom date & time</option>
              </select>
            </div>
          </div>

          {offsetType === "custom" && (
            <div>
              <label
                htmlFor="remCustomAt"
                className="mb-1.5 block text-xs font-medium text-[#443f38]"
              >
                Custom Reminder Date & Time{" "}
                <span className="text-rose-600">*</span>
              </label>
              <input
                id="remCustomAt"
                type="datetime-local"
                required
                value={customRemindAt}
                onChange={(e) => setCustomRemindAt(e.target.value)}
                className="field-input w-full rounded-xl px-3 py-2 font-mono-num text-sm"
              />
            </div>
          )}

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
              {submitting ? "Saving..." : "Create Reminder"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function RemindersClient() {
  const [reminders, setReminders] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [notifPerm, setNotifPerm] = useState("unsupported");

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPerm(Notification.permission);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [remRes, appRes] = await Promise.all([
        fetch("/api/reminders", { cache: "no-store" }),
        fetch("/api/applications?archived=false", { cache: "no-store" }),
      ]);
      const [remData, appData] = await Promise.all([
        remRes.json(),
        appRes.json(),
      ]);
      if (!remRes.ok) {
        setError(remData.error || "Failed to load reminders.");
        setReminders([]);
        return;
      }
      setReminders(remData.reminders || []);
      setApplications(appData.applications || []);
    } catch (err) {
      setError(err.message || "Network error while loading reminders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const onRefresh = () => loadData();
    window.addEventListener("placed:reminders-updated", onRefresh);
    return () =>
      window.removeEventListener("placed:reminders-updated", onRefresh);
  }, [loadData]);

  const requestNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotifPerm(result);
    } catch {}
  };

  const handleCompleteAndRemove = async (id) => {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/reminders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Completed" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to complete reminder.");
        return;
      }
      window.dispatchEvent(new Event("placed:reminders-updated"));
    } catch (err) {
      setError(err.message || "Network error.");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    setError("");
    try {
      const res = await fetch(`/api/reminders/${deleteTarget._id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to delete reminder.");
        return;
      }
      setDeleteTarget(null);
      window.dispatchEvent(new Event("placed:reminders-updated"));
    } catch (err) {
      setError(err.message || "Network error.");
    } finally {
      setBusyId(null);
    }
  };

  const now = Date.now();
  const dueList = reminders.filter(
    (r) => r.status === "Triggered" || new Date(r.remindAt).getTime() <= now
  );
  const upcomingList = reminders.filter(
    (r) => r.status !== "Triggered" && new Date(r.remindAt).getTime() > now
  );

  const renderCard = (rem, isDue) => (
    <li
      key={rem._id}
      className={`card-surface card-interactive flex flex-wrap items-start justify-between gap-4 p-4 sm:p-5 ${
        isDue ? "border-amber-300/90 bg-amber-50/45" : "bg-white"
      }`}
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-[15px] font-semibold text-[#141210]">
            {rem.title}
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
              rem.isAuto
                ? "border-sky-200 bg-sky-50 text-sky-800"
                : "border-[#e4e0d8] bg-[#faf8f4] text-[#5c574f]"
            }`}
          >
            {OFFSET_LABELS[rem.offsetType] || rem.offsetType}
          </span>
          {isDue && (
            <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
              Due
            </span>
          )}
        </div>

        <div className="text-xs text-[#5c574f]">
          {rem.application ? (
            <Link
              href={`/applications/${rem.application._id}`}
              className="font-semibold text-[#2a2622] hover:underline"
            >
              {rem.application.companyName} — {rem.application.jobRole}
            </Link>
          ) : (
            "Application"
          )}
          {rem.round?.name ? ` · Round: ${rem.round.name}` : ""}
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono-num text-[11px] text-[#8a8377]">
          <span>
            <strong className="font-medium text-[#5c574f]">Notify:</strong>{" "}
            {formatDateTime(rem.remindAt)}
          </span>
          <span>
            <strong className="font-medium text-[#5c574f]">Event:</strong>{" "}
            {formatDateTime(rem.eventAt)}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          disabled={busyId === rem._id}
          onClick={() => handleCompleteAndRemove(rem._id)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Done & Remove</span>
        </button>
        <button
          type="button"
          disabled={busyId === rem._id}
          onClick={() => setDeleteTarget(rem)}
          title="Delete reminder"
          aria-label={`Delete ${rem.title}`}
          className="rounded-lg p-1.5 text-[#5c574f] transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="animate-rise flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8377]">
            Alerts & Schedule
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#141210]">
            Reminders
          </h1>
          <p className="mt-1 text-sm text-[#5c574f]">
            Scheduled tests auto-remind 1 day before and on the day. Completed reminders are removed.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {notifPerm === "default" && (
            <button
              type="button"
              onClick={requestNotifications}
              className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium"
            >
              <BellRing className="h-3.5 w-3.5 text-amber-600" />
              <span>Enable Browser Notifications</span>
            </button>
          )}
          {notifPerm === "granted" && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              <Bell className="h-3.5 w-3.5" />
              <span>Browser notifications on</span>
            </span>
          )}
          {notifPerm === "denied" && (
            <span className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
              Notifications blocked in browser
            </span>
          )}

          <button
            type="button"
            onClick={() => setFormOpen(true)}
            disabled={applications.length === 0}
            className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Add Reminder</span>
          </button>
        </div>
      </header>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="card-surface h-24 animate-pulse bg-white/80"
            />
          ))}
        </div>
      ) : reminders.length === 0 ? (
        <div className="card-surface border-dashed border-[#d4cec2] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e4e0d8] bg-[#faf8f4] text-[#8a8377]">
            <CalendarClock className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-base font-semibold text-[#141210]">
            No active reminders
          </h2>
          <p className="mt-1 text-sm text-[#5c574f]">
            Schedule a date on any hiring round to auto-create 1-day-before and on-the-day reminders, or add a custom reminder.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {dueList.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-800">
                Due / Sent ({dueList.length})
              </h2>
              <ul className="space-y-3">
                {dueList.map((r) => renderCard(r, true))}
              </ul>
            </section>
          )}

          {upcomingList.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a8377]">
                Upcoming ({upcomingList.length})
              </h2>
              <ul className="space-y-3">
                {upcomingList.map((r) => renderCard(r, false))}
              </ul>
            </section>
          )}
        </div>
      )}

      <ReminderFormModal
        open={formOpen}
        applications={applications}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete reminder?"
        description={
          deleteTarget ? `Remove reminder "${deleteTarget.title}"?` : ""
        }
        confirmLabel="Delete"
        loading={busyId === deleteTarget?._id}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
