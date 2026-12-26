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
import {
  formatDateTime,
  isValidHttpUrl,
} from "@/lib/constants";

function getStatusPillStyle(status) {
  if (status === "Completed") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (
    status === "Email Received" ||
    status === "Scheduled" ||
    status === "In Progress" ||
    status === "Awaiting Result"
  ) {
    return "bg-amber-50 text-amber-700 border-amber-200";
  }
  return "bg-slate-100 text-slate-600 border-slate-200";
}

function getResultPillStyle(result) {
  if (result === "Cleared") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (result === "Not Cleared") return "bg-rose-50 text-rose-700 border-rose-200";
  if (result === "Awaiting Result") return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-slate-100 text-slate-600 border-slate-200";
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
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Hiring Rounds</h2>
          <p className="text-xs text-slate-500">
            Click a dot to edit details. Hold the grip handle to drag rounds up or down.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {reordering && (
            <span className="text-xs text-slate-500">Saving order...</span>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingRound(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            <span>Add Round</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-slate-500">Loading rounds...</p>
      ) : (
        <div className="mt-5 space-y-6">
          {/* Detailed Visual Timeline */}
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Timeline
              </span>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Completed
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Active
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" /> Upcoming
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Not Cleared
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-slate-400 bg-white" /> Cancelled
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
                    className={`rounded-lg border bg-white p-3.5 transition-shadow ${
                      isDragging
                        ? "z-10 border-slate-900 bg-slate-50 shadow-md ring-1 ring-slate-900"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onPointerDown={(e) => handlePointerDown(round._id, e)}
                        aria-label={`Hold and drag to reorder ${round.name}`}
                        title="Hold and drag to reorder"
                        className="mt-0.5 cursor-grab touch-none rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 active:cursor-grabbing"
                      >
                        <GripVertical className="h-4 w-4" />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="text-xs font-medium text-slate-400">
                              #{index + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditRound(round)}
                              className="truncate text-sm font-semibold text-slate-900 hover:underline"
                            >
                              {round.name}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-xs font-medium ${getStatusPillStyle(
                                round.status
                              )}`}
                            >
                              {round.status}
                            </span>
                            {round.result && round.result !== "Pending" && (
                              <span
                                className={`rounded-full border px-2 py-0.5 text-xs font-medium ${getResultPillStyle(
                                  round.result
                                )}`}
                              >
                                Result: {round.result}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          {round.scheduledAt && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {formatDateTime(round.scheduledAt)}
                            </span>
                          )}
                          {round.mode && round.mode !== "Not Set" && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {round.mode}
                            </span>
                          )}
                          {locationValue &&
                            (locationIsUrl ? (
                              <a
                                href={locationValue}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-sky-700 hover:underline"
                              >
                                <span>Meeting link</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span className="truncate">{locationValue}</span>
                            ))}
                        </div>

                        {round.instructions && (
                          <p className="mt-2 line-clamp-2 whitespace-pre-wrap text-xs text-slate-600">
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
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(round)}
                          title="Delete round"
                          aria-label={`Delete ${round.name}`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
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
