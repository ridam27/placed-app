export const APPLICATION_STATUSES = [
  "Applied",
  "In Progress",
  "Awaiting Response",
  "Selected",
  "Rejected",
  "Withdrawn",
];

export const STATUS_STYLES = {
  Applied: "bg-sky-50 text-sky-800 border-sky-200/80",
  "In Progress": "bg-amber-50 text-amber-800 border-amber-200/90",
  "Awaiting Response": "bg-violet-50 text-violet-800 border-violet-200/80",
  Selected: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
  Rejected: "bg-rose-50 text-rose-800 border-rose-200/80",
  Withdrawn: "bg-stone-100 text-stone-600 border-stone-200",
};

export const STATUS_DOT_COLORS = {
  Applied: "bg-sky-500",
  "In Progress": "bg-amber-500",
  "Awaiting Response": "bg-violet-500",
  Selected: "bg-emerald-500",
  Rejected: "bg-rose-500",
  Withdrawn: "bg-stone-400",
};

const AVATAR_PALETTES = [
  "bg-[#efe9dd] text-[#5b4322] border-[#dfd5c1]",
  "bg-[#e6f0ee] text-[#1f4d46] border-[#c8dcd7]",
  "bg-[#e8edf6] text-[#26416b] border-[#ccd6e6]",
  "bg-[#f3e9ea] text-[#6d2c36] border-[#e2cfd2]",
  "bg-[#eeeaf5] text-[#44316b] border-[#d8d0e7]",
  "bg-[#f2ece1] text-[#664516] border-[#e2d5be]",
];

export function getCompanyMonogram(name = "") {
  const cleaned = String(name).trim();
  if (!cleaned) return "?";
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function getCompanyAvatarStyle(name = "") {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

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
  completed: "bg-emerald-600 border-emerald-700 text-white shadow-xs",
  active: "bg-amber-500 border-amber-600 text-white shadow-xs",
  not_cleared: "bg-rose-600 border-rose-700 text-white shadow-xs",
  cancelled: "bg-white border-stone-400 text-stone-500 border-dashed",
  upcoming: "bg-[#f5f3ee] border-[#cbc4b6] text-[#78716c]",
};

export const ROUND_BAR_STYLES = {
  completed: "bg-emerald-500",
  active: "bg-amber-400",
  not_cleared: "bg-rose-400",
  cancelled: "bg-stone-300",
  upcoming: "bg-[#e4e0d8]",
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
