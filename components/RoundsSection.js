"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus,
  GripVertical,
  Pencil,
  Trash2,
  Calendar,
  ExternalLink,
  MapPin,
  AlertCircle,
} from "lucide-react";
import RoundTimeline from "@/components/RoundTimeline";
import RoundFormModal from "@/components/RoundFormModal";
import ConfirmModal from "@/components/ConfirmModal";
import { formatDateTime, isValidHttpUrl } from "@/lib/constants";

function getStatusPillStyle(status) {
  if (status === "Completed")
    return "bg-emerald-50 text-emerald-800 border-emerald-200/90";
  if (
    status === "Email Received" ||
    status === "Scheduled" ||
    status === "In Progress" ||
    status === "Awaiting Result"
  ) {
    return "bg-amber-50 text-amber-800 border-amber-200/90";
  }
  return "bg-stone-100 text-stone-600 border-stone-200";
}

function getResultPillStyle(result) {
  if (result === "Cleared")
    return "bg-emerald-50 text-emerald-800 border-emerald-200/90";
  if (result === "Not Cleared")
    return "bg-rose-50 text-rose-800 border-rose-200/90";
  if (result === "Awaiting Result")
    return "bg-amber-50 text-amber-800 border-amber-200/90";
  return "bg-stone-100 text-stone-600 border-stone-200";
}

export default function RoundsSection({ applicationId }) {
  const [rounds, setRounds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reordering, setReordering] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingRound, setEditingRound] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Pointer drag state
  const [draggingId, setDraggingId] = useState(null);
  const draggingIdRef = useRef(null);
  const roundsRef = useRef([]);
  const itemRefs = useRef(new Map());
  const orderChangedRef = useRef(false);

  useEffect(() => {
    roundsRef.current = rounds;
  }, [rounds]);

  const loadRounds = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/applications/${applicationId}/rounds`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load hiring rounds.");
        setRounds([]);
        return;
      }
      setRounds(data.rounds || []);
    } catch (err) {
      setError(err.message || "Network error while loading hiring rounds.");
      setRounds([]);
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    loadRounds();
  }, [loadRounds]);

  const persistOrder = useCallback(
    async (orderedRounds) => {
      setReordering(true);
      setError("");
      try {
        const res = await fetch(
          `/api/applications/${applicationId}/rounds/reorder`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderedRoundIds: orderedRounds.map((r) => r._id),
            }),
          }
        );
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Failed to save new round order.");
          await loadRounds();
          return;
        }
        setRounds(data.rounds || orderedRounds);
      } catch (err) {
        setError(err.message || "Network error while reordering rounds.");
        await loadRounds();
      } finally {
        setReordering(false);
      }
    },
    [applicationId, loadRounds]
  );

  const handlePointerDown = (roundId, e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    draggingIdRef.current = roundId;
    orderChangedRef.current = false;
    setDraggingId(roundId);
  };

  useEffect(() => {
    if (!draggingId) return;

    const handlePointerMove = (e) => {
      const activeId = draggingIdRef.current;
      if (!activeId) return;

      const current = roundsRef.current;
      const fromIndex = current.findIndex((r) => r._id === activeId);
      if (fromIndex === -1) return;

      const pointerY = e.clientY;
      let targetIndex = fromIndex;

      for (let i = 0; i < current.length; i++) {
        const el = itemRefs.current.get(current[i]._id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        if (i < fromIndex && pointerY < midY) {
          targetIndex = i;
          break;
        }
        if (i > fromIndex && pointerY > midY) {
          targetIndex = i;
        }
      }

      if (targetIndex !== fromIndex) {
        const next = [...current];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(targetIndex, 0, moved);
        roundsRef.current = next;
        orderChangedRef.current = true;
        setRounds(next);
      }
    };

    const handlePointerUp = () => {
      draggingIdRef.current = null;
      setDraggingId(null);
      if (orderChangedRef.current) {
        orderChangedRef.current = false;
        persistOrder(roundsRef.current);
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [draggingId, persistOrder]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/rounds/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete round.");
        return;
      }
      setDeleteTarget(null);
      await loadRounds();
      window.dispatchEvent(new Event("placed:reminders-updated"));
    } catch (err) {
      setError(err.message || "Network error while deleting round.");
    } finally {
      setDeleting(false);
    }
  };

  const openEditRound = (round) => {
    setEditingRound(round);
    setFormOpen(true);
  };

  return (
    <section
      style={{ animationDelay: "90ms" }}
      className="card-surface animate-rise p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ece8df] pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#141210]">
            Hiring Rounds
          </h2>
          <p className="text-xs text-[#8a8377]">
            Click any dot to edit details · Hold the grip handle to drag rounds up or down.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {reordering && (
            <span className="font-mono-num text-[11px] text-amber-700">
              Saving order…
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingRound(null);
              setFormOpen(true);
            }}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            <span>Add Round</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="mt-5 space-y-3">
          <div className="h-24 animate-pulse rounded-xl bg-[#f5f3ee]" />
          <div className="h-16 animate-pulse rounded-xl bg-[#f5f3ee]" />
        </div>
      ) : (
        <div className="mt-5 space-y-6">
          {/* Detailed Timeline Box */}
          <div className="rounded-2xl border border-[#ece8df] bg-[#faf8f4] p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a8377]">
                Progress Timeline
              </span>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5c574f]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                  Completed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  Active
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full border border-[#cbc4b6] bg-[#f5f3ee]" />
                  Upcoming
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
                  Not Cleared
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-stone-400 bg-white" />
                  Cancelled
                </span>
              </div>
            </div>
            <RoundTimeline
              rounds={rounds}
              selectedRoundId={editingRound?._id || null}
              onSelectRound={openEditRound}
            />
          </div>

          {/* Draggable Rounds List */}
          {rounds.length > 0 && (
            <ul className="space-y-2.5">
              {rounds.map((round, index) => {
                const isDragging = draggingId === round._id;
                const locationValue = round.locationOrMeetingLink || "";
                const locationIsUrl =
                  locationValue && isValidHttpUrl(locationValue);

                return (
                  <li
                    key={round._id}
                    ref={(el) => {
                      if (el) itemRefs.current.set(round._id, el);
                      else itemRefs.current.delete(round._id);
                    }}
                    className={`rounded-xl border bg-white p-4 transition-all duration-150 ${
                      isDragging
                        ? "z-10 scale-[1.01] border-[#141210] bg-[#faf8f4] shadow-lg ring-1 ring-[#141210]"
                        : "border-[#e4e0d8] hover:border-[#cbc4b6]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onPointerDown={(e) => handlePointerDown(round._id, e)}
                        aria-label={`Hold and drag to reorder ${round.name}`}
                        title="Hold and drag to reorder"
                        className="mt-0.5 cursor-grab touch-none rounded-lg p-1 text-[#a8a093] transition-colors hover:bg-[#f2efe8] hover:text-[#141210] active:cursor-grabbing"
                      >
                        <GripVertical className="h-4 w-4" />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="font-mono-num text-xs font-medium text-[#8a8377]">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditRound(round)}
                              className="truncate font-display text-[15px] font-semibold text-[#141210] hover:underline"
                            >
                              {round.name}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getStatusPillStyle(
                                round.status
                              )}`}
                            >
                              {round.status}
                            </span>
                            {round.result && round.result !== "Pending" && (
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getResultPillStyle(
                                  round.result
                                )}`}
                              >
                                Result: {round.result}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5c574f]">
                          {round.scheduledAt && (
                            <span className="inline-flex items-center gap-1 font-mono-num">
                              <Calendar className="h-3.5 w-3.5 text-[#8a8377]" />
                              {formatDateTime(round.scheduledAt)}
                            </span>
                          )}
                          {round.mode && round.mode !== "Not Set" && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-[#8a8377]" />
                              {round.mode}
                            </span>
                          )}
                          {locationValue &&
                            (locationIsUrl ? (
                              <a
                                href={locationValue}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-sky-800 hover:underline"
                              >
                                <span>Meeting link</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span className="truncate">{locationValue}</span>
                            ))}
                        </div>

                        {round.instructions && (
                          <p className="mt-2 line-clamp-2 whitespace-pre-wrap text-xs leading-relaxed text-[#5c574f]">
                            {round.instructions}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditRound(round)}
                          title="Edit round"
                          aria-label={`Edit ${round.name}`}
                          className="rounded-lg p-1.5 text-[#5c574f] transition-colors hover:bg-[#f2efe8] hover:text-[#141210]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(round)}
                          title="Delete round"
                          aria-label={`Delete ${round.name}`}
                          className="rounded-lg p-1.5 text-[#5c574f] transition-colors hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <RoundFormModal
        open={formOpen}
        applicationId={applicationId}
        initialRound={editingRound}
        onClose={() => {
          setFormOpen(false);
          setEditingRound(null);
        }}
        onSaved={() => {
          loadRounds();
          window.dispatchEvent(new Event("placed:reminders-updated"));
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete hiring round?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.name}" from this application?`
            : ""
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
