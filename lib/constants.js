export const APPLICATION_STATUSES = [
  "Applied",
  "In Progress",
  "Awaiting Response",
  "Selected",
  "Rejected",
  "Withdrawn",
];

export const STATUS_STYLES = {
  Applied: "bg-sky-50 text-sky-700 border-sky-200",
  "In Progress": "bg-amber-50 text-amber-700 border-amber-200",
  "Awaiting Response": "bg-violet-50 text-violet-700 border-violet-200",
  Selected: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
  Withdrawn: "bg-slate-100 text-slate-600 border-slate-200",
};

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function toDateInputValue(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function isValidHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const ROUND_PRESETS = [
  "Online Assessment",
  "Technical Assessment",
  "Technical Interview",
  "Managerial Interview",
  "HR Interview",
  "Final Result",
];

export const ROUND_STATUSES = [
  "Not Started",
  "Email Received",
  "Scheduled",
  "In Progress",
  "Completed",
  "Awaiting Result",
  "Cancelled",
];

export const ROUND_RESULTS = [
  "Pending",
  "Awaiting Result",
  "Cleared",
  "Not Cleared",
  "Cancelled",
];

export const ROUND_MODES = ["Not Set", "Online", "In-Person", "Hybrid"];

export function getRoundVisualState(round) {
  if (!round) return "upcoming";
  if (round.result === "Not Cleared") return "not_cleared";
  if (round.status === "Cancelled" || round.result === "Cancelled") return "cancelled";
  if (round.result === "Cleared" || round.status === "Completed") return "completed";
  if (
    round.status === "Email Received" ||
    round.status === "Scheduled" ||
    round.status === "In Progress" ||
    round.status === "Awaiting Result" ||
    round.result === "Awaiting Result"
  ) {
    return "active";
  }
  return "upcoming";
}

export const ROUND_DOT_STYLES = {
  completed: "bg-emerald-500 border-emerald-600 text-white",
  active: "bg-amber-500 border-amber-600 text-white",
  not_cleared: "bg-rose-500 border-rose-600 text-white",
  cancelled: "bg-slate-300 border-slate-400 text-slate-600 border-dashed",
  upcoming: "bg-slate-200 border-slate-300 text-slate-600",
};

export const ROUND_BAR_STYLES = {
  completed: "bg-emerald-500",
  active: "bg-amber-400",
  not_cleared: "bg-rose-400",
  cancelled: "bg-slate-300",
  upcoming: "bg-slate-200",
};

export const ROUND_BADGE_STYLES = {
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  active: "bg-amber-50 text-amber-700 border-amber-200",
  not_cleared: "bg-rose-50 text-rose-700 border-rose-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
  upcoming: "bg-slate-50 text-slate-600 border-slate-200",
};

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function toDateTimeLocalValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Returns an application's current hiring round:
 * the first non-completed, non-cleared, non-cancelled round,
 * falling back to the last round if all are finished.
 */
export function getCurrentRound(rounds = []) {
  if (!Array.isArray(rounds) || rounds.length === 0) return null;
  const active = rounds.find(
    (r) =>
      r.status !== "Completed" &&
      r.status !== "Cancelled" &&
      r.result !== "Cleared" &&
      r.result !== "Not Cleared" &&
      r.result !== "Cancelled"
  );
  return active || rounds[rounds.length - 1];
}
