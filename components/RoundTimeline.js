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
        {compact ? "No rounds added yet" : "No hiring rounds added yet. Add your first round below."}
      </p>
    );
  }

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div
        className={`flex items-start ${
          compact ? "min-w-fit gap-0" : "min-w-fit gap-0 py-2"
        }`}
      >
        {rounds.map((round, index) => {
          const state = getRoundVisualState(round);
          const dotStyle = ROUND_DOT_STYLES[state] || ROUND_DOT_STYLES.upcoming;
          const nextBarStyle = ROUND_BAR_STYLES[state] || ROUND_BAR_STYLES.upcoming;
          const isSelected = selectedRoundId && selectedRoundId === round._id;
          const isLast = index === rounds.length - 1;

          const tooltip = `${index + 1}. ${round.name} — ${round.status}${
            round.result && round.result !== "Pending" ? ` (${round.result})` : ""
          }${round.scheduledAt ? ` · ${formatDateTime(round.scheduledAt)}` : ""}`;

          return (
            <div
              key={round._id || `${round.name}-${index}`}
              className={`flex items-start ${isLast ? "" : "flex-1"}`}
            >
              <div
                className={`flex flex-col items-center ${
                  compact ? "w-auto" : "w-28 shrink-0 px-1"
                }`}
              >
                <div className="flex w-full items-center">
                  {compact ? (
                    <>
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
                        <div className={`h-1 w-6 shrink-0 ${nextBarStyle}`} />
                      )}
                    </>
                  ) : (
                    <>
                      <div
                        className={`h-1 flex-1 ${
                          index === 0
                            ? "bg-transparent"
                            : ROUND_BAR_STYLES[getRoundVisualState(rounds[index - 1])] ||
                              "bg-slate-200"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={
                          onSelectRound ? () => onSelectRound(round) : undefined
                        }
                        title={tooltip}
                        aria-label={tooltip}
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-transform ${dotStyle} ${
                          onSelectRound ? "cursor-pointer hover:scale-110" : "cursor-default"
                        } ${isSelected ? "ring-2 ring-slate-900 ring-offset-2" : ""}`}
                      >
                        {index + 1}
                      </button>
                      <div
                        className={`h-1 flex-1 ${
                          isLast ? "bg-transparent" : nextBarStyle
                        }`}
                      />
                    </>
                  )}
                </div>

                {!compact && (
                  <button
                    type="button"
                    onClick={onSelectRound ? () => onSelectRound(round) : undefined}
                    className="mt-2 w-full text-center"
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
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
