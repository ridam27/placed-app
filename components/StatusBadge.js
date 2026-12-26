import { STATUS_DOT_COLORS, STATUS_STYLES } from "@/lib/constants";

export default function StatusBadge({ status }) {
  const style =
    STATUS_STYLES[status] || "bg-stone-100 text-stone-700 border-stone-200";
  const dot = STATUS_DOT_COLORS[status] || "bg-stone-400";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-[0.01em] whitespace-nowrap ${style}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
      <span>{status}</span>
    </span>
  );
}
