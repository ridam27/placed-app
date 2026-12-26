"use client";

import { Check, X } from "lucide-react";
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
      <p className="text-xs text-[#8a8377]">
        {compact
          ? "No rounds added yet"
          : "No hiring rounds added yet. Add your first round below."}
      </p>
    );
  }

  return (
    <div className="w-full min-w-0 overflow-x-auto pb-1">
      {!compact && rounds.length > 2 && (
        <p className="mb-1.5 text-[10px] font-medium tracking-wide text-[#8a8377] sm:hidden">
          Swipe horizontally to view all rounds →
        </p>
      )}
      <div
        className={`flex items-start ${
          compact ? "w-fit items-center" : "w-fit min-w-full py-2.5"
        }`}
      >
        {rounds.map((round, index) => {
          const state = getRoundVisualState(round);
          const prevState =
            index > 0 ? getRoundVisualState(rounds[index - 1]) : null;
          const dotStyle = ROUND_DOT_STYLES[state] || ROUND_DOT_STYLES.upcoming;
          const leftBarStyle = prevState
            ? ROUND_BAR_STYLES[prevState] || "bg-[#e4e0d8]"
            : "bg-transparent";
          const rightBarStyle =
            ROUND_BAR_STYLES[state] || ROUND_BAR_STYLES.upcoming;
          const isSelected = selectedRoundId && selectedRoundId === round._id;
          const isLast = index === rounds.length - 1;
          const isActive = state === "active";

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
                    className={`flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition-transform duration-150 hover:scale-125 ${dotStyle} ${
                      isActive ? "dot-pulse" : ""
                    } ${isSelected ? "ring-2 ring-[#141210] ring-offset-1" : ""}`}
                  >
                    {state === "completed" && (
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    )}
                    {state === "not_cleared" && (
                      <X className="h-2.5 w-2.5 stroke-[3]" />
                    )}
                  </button>
                ) : (
                  <span
                    title={tooltip}
                    aria-label={tooltip}
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${dotStyle}`}
                  >
                    {state === "completed" && (
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    )}
                    {state === "not_cleared" && (
                      <X className="h-2.5 w-2.5 stroke-[3]" />
                    )}
                  </span>
                )}
                {!isLast && (
                  <div
                    className={`h-[3px] w-7 shrink-0 rounded-full transition-colors ${rightBarStyle}`}
                  />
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
                <div className={`h-[3px] flex-1 transition-colors ${leftBarStyle}`} />
                <button
                  type="button"
                  onClick={onSelectRound ? () => onSelectRound(round) : undefined}
                  title={tooltip}
                  aria-label={tooltip}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 font-mono-num text-xs font-semibold transition-transform duration-150 ${dotStyle} ${
                    isActive ? "dot-pulse" : ""
                  } ${
                    onSelectRound
                      ? "cursor-pointer hover:scale-110"
                      : "cursor-default"
                  } ${isSelected ? "ring-2 ring-[#141210] ring-offset-2" : ""}`}
                >
                  {state === "completed" ? (
                    <Check className="h-4 w-4 stroke-[2.75]" />
                  ) : state === "not_cleared" ? (
                    <X className="h-4 w-4 stroke-[2.75]" />
                  ) : (
                    index + 1
                  )}
                </button>
                <div
                  className={`h-[3px] flex-1 transition-colors ${
                    isLast ? "bg-transparent" : rightBarStyle
                  }`}
                />
              </div>

              <button
                type="button"
                onClick={onSelectRound ? () => onSelectRound(round) : undefined}
                className={`mt-2.5 w-full min-w-0 max-w-full overflow-hidden px-1.5 text-center transition-opacity hover:opacity-80 ${
                  onSelectRound ? "cursor-pointer" : "cursor-default"
                }`}
              >
                <div className="truncate text-xs font-semibold text-[#141210]">
                  {round.name}
                </div>
                <div className="mt-0.5 truncate text-[11px] text-[#5c574f]">
                  {round.status}
                </div>
                {round.result && round.result !== "Pending" && (
                  <div
                    className={`mt-0.5 truncate text-[11px] font-medium ${
                      round.result === "Cleared"
                        ? "text-emerald-700"
                        : round.result === "Not Cleared"
                          ? "text-rose-700"
                          : "text-amber-700"
                    }`}
                  >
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
