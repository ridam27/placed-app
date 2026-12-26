"use client";

import {
  getRoundVisualState,
  ROUND_BAR_STYLES,
  ROUND_DOT_STYLES,
  formatDateTime,
} from "@/lib/constants";

export default function RoundTimeline({
  rounds = [],
  compact = false,
  selectedRoundId = null,
  onSelectRound,
}) {
  if (!rounds || rounds.length === 0) {
    return (
      <p className="text-xs text-slate-400">
        {compact
          ? "No rounds added yet"
          : "No hiring rounds added yet. Add your first round below."}
      </p>
    );
  }

  return (
    <div className="w-full min-w-0 overflow-x-auto pb-1">
      {!compact && rounds.length > 2 && (
        <p className="mb-1 text-[10px] text-slate-400 sm:hidden">
          Swipe horizontally to see all rounds →
        </p>
      )}
      <div
        className={`flex items-start ${
          compact ? "w-fit" : "w-fit min-w-full py-2"
        }`}
      >
        {rounds.map((round, index) => {
          const state = getRoundVisualState(round);
          const prevState =
            index > 0 ? getRoundVisualState(rounds[index - 1]) : null;
          const dotStyle = ROUND_DOT_STYLES[state] || ROUND_DOT_STYLES.upcoming;
          const leftBarStyle = prevState
            ? ROUND_BAR_STYLES[prevState] || "bg-slate-200"
            : "bg-transparent";
          const rightBarStyle =
            ROUND_BAR_STYLES[state] || ROUND_BAR_STYLES.upcoming;
          const isSelected = selectedRoundId && selectedRoundId === round._id;
          const isLast = index === rounds.length - 1;

          const tooltip = `${index + 1}. ${round.name} — ${round.status}${
            round.result && round.result !== "Pending"
              ? ` (${round.result})`
              : ""
          }${round.scheduledAt ? ` · ${formatDateTime(round.scheduledAt)}` : ""}`;

          if (compact) {
            return (
              <div
                key={round._id || `${round.name}-${index}`}
                className="flex shrink-0 items-center"
              >
                {onSelectRound ? (
                  <button
                    type="button"
                    onClick={() => onSelectRound(round)}
                    title={tooltip}
                    aria-label={tooltip}
                    className={`h-3.5 w-3.5 shrink-0 cursor-pointer rounded-full border-2 transition-transform hover:scale-125 ${dotStyle} ${
                      isSelected ? "ring-2 ring-slate-900 ring-offset-1" : ""
                    }`}
                  />
                ) : (
                  <span
                    title={tooltip}
                    aria-label={tooltip}
                    className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 ${dotStyle}`}
                  />
                )}
                {!isLast && (
                  <div className={`h-1 w-6 shrink-0 ${rightBarStyle}`} />
                )}
              </div>
            );
          }

          return (
            <div
              key={round._id || `${round.name}-${index}`}
              className="flex min-w-28 flex-1 shrink-0 flex-col items-center"
            >
              <div className="flex w-full items-center">
                <div className={`h-1 flex-1 ${leftBarStyle}`} />
                <button
                  type="button"
                  onClick={onSelectRound ? () => onSelectRound(round) : undefined}
                  title={tooltip}
                  aria-label={tooltip}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-transform ${dotStyle} ${
                    onSelectRound
                      ? "cursor-pointer hover:scale-110"
                      : "cursor-default"
                  } ${isSelected ? "ring-2 ring-slate-900 ring-offset-2" : ""}`}
                >
                  {index + 1}
                </button>
                <div
                  className={`h-1 flex-1 ${
                    isLast ? "bg-transparent" : rightBarStyle
                  }`}
                />
              </div>

              <button
                type="button"
                onClick={onSelectRound ? () => onSelectRound(round) : undefined}
                className={`mt-2 w-full min-w-0 max-w-full overflow-hidden px-1.5 text-center ${
                  onSelectRound ? "cursor-pointer" : "cursor-default"
                }`}
              >
                <div className="truncate text-xs font-medium text-slate-900">
                  {round.name}
                </div>
                <div className="truncate text-[11px] text-slate-500">
                  {round.status}
                </div>
                {round.result && round.result !== "Pending" && (
                  <div className="truncate text-[11px] font-medium text-slate-700">
                    {round.result}
                  </div>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
