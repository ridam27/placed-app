"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Sparkles,
  Upload,
  X,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Plus,
} from "lucide-react";
import {
  APPLICATION_STATUSES,
  ROUND_MODES,
  ROUND_RESULTS,
  ROUND_STATUSES,
} from "@/lib/constants";

function makeEmptyRound() {
  return {
    _key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    roundDate: "",
    roundTime: "",
    mode: "Not Set",
    meetingLink: "",
    instructions: "",
    status: "Not Started",
    result: "Pending",
  };
}

function buildScheduledIso(round) {
  if (!round?.roundDate) return null;
  const time = round.roundTime || "09:00";
  const parsed = new Date(`${round.roundDate}T${time}:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export default function ExtractClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedAppId = searchParams.get("applicationId") || "";

  const fileInputRef = useRef(null);
  const [emailText, setEmailText] = useState("");
  const [file, setFile] = useState(null);
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState("");

  const [review, setReview] = useState(null);
  const [modelUsed, setModelUsed] = useState("");

  const [applications, setApplications] = useState([]);
  const [targetMode, setTargetMode] = useState(
    preselectedAppId ? "existing" : "new"
  );
  const [selectedAppId, setSelectedAppId] = useState(preselectedAppId);
  const [roundAction, setRoundAction] = useState("add_all");
  const [selectedRoundId, setSelectedRoundId] = useState("");
  const [updateAppStatus, setUpdateAppStatus] = useState(false);
  const [updateAppDetails, setUpdateAppDetails] = useState(true);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(null);

  useEffect(() => {
    fetch("/api/applications?archived=false", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.applications)) {
          setApplications(data.applications);
        }
      })
      .catch(() => {});
  }, []);

  const selectedApp = useMemo(
    () => applications.find((a) => a._id === selectedAppId) || null,
    [applications, selectedAppId]
  );

  const handleFileChange = (e) => {
    const picked = e.target.files?.[0] || null;
    if (!picked) return;
    if (picked.size > 10 * 1024 * 1024) {
      setExtractError("File must be under 10 MB.");
      e.target.value = "";
      return;
    }
    setExtractError("");
    setFile(picked);
  };

  const clearFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleExtract = async (e) => {
    e.preventDefault();
    setExtractError("");
    setSaveError("");
    setSaveSuccess(null);

    if (!emailText.trim() && !file) {
      setExtractError("Paste email text or select a screenshot/PDF first.");
      return;
    }

    setExtracting(true);
    try {
      const formData = new FormData();
      if (emailText.trim()) formData.set("emailText", emailText.trim());
      if (file) formData.set("file", file);

      const res = await fetch("/api/ai/extract", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setExtractError(data.error || "Extraction failed.");
        return;
      }

      const ext = data.extracted || {};
      const extractedRounds = Array.isArray(ext.rounds)
        ? ext.rounds.map((r, idx) => ({
            ...makeEmptyRound(),
            ...r,
            _key: `${Date.now()}-${idx}`,
            status: r.status || "Not Started",
            result: r.result || "Pending",
          }))
        : [];

      setReview({
        companyName: ext.companyName || "",
        jobRole: ext.jobRole || "",
        package: ext.package || "",
        jobDescription: ext.jobDescription || "",
        additionalInfo: ext.additionalInfo || "",
        applicationStatus: ext.applicationStatus || "",
        summaryNote: ext.summaryNote || "",
        rounds: extractedRounds,
      });
      setModelUsed(data.model || "");
      clearFile();

      if (preselectedAppId) {
        setTargetMode("existing");
        setSelectedAppId(preselectedAppId);
      } else if (ext.companyName) {
        const needle = ext.companyName.toLowerCase();
        const match = applications.find((a) =>
          a.companyName.toLowerCase().includes(needle)
        );
        if (match) {
          setTargetMode("existing");
          setSelectedAppId(match._id);
        } else {
          setTargetMode("new");
        }
      }

      setRoundAction("add_all");
      setUpdateAppStatus(Boolean(ext.applicationStatus));
      setUpdateAppDetails(true);
    } catch (err) {
      setExtractError(err.message || "Network error during extraction.");
    } finally {
      setExtracting(false);
    }
  };

  const updateField = (key) => (e) => {
    setReview((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const updateRound = (key, field) => (e) => {
    const val = e.target.value;
    setReview((prev) => ({
      ...prev,
      rounds: prev.rounds.map((r) =>
        r._key === key ? { ...r, [field]: val } : r
      ),
    }));
  };

  const addEmptyRound = () => {
    setReview((prev) => ({
      ...prev,
      rounds: [...prev.rounds, makeEmptyRound()],
    }));
  };

  const removeRound = (key) => {
    setReview((prev) => ({
      ...prev,
      rounds: prev.rounds.filter((r) => r._key !== key),
    }));
  };

  const handleConfirmSave = async () => {
    if (!review) return;
    setSaveError("");
    setSaveSuccess(null);

    if (targetMode === "new") {
      if (!review.companyName.trim()) {
        setSaveError("Company name is required to create a new application.");
        return;
      }
      if (!review.jobRole.trim()) {
        setSaveError("Job role is required to create a new application.");
        return;
      }
    } else if (!selectedAppId) {
      setSaveError("Select an existing application to update.");
      return;
    } else if (roundAction === "update_one" && !selectedRoundId) {
      setSaveError("Select which existing round to update.");
      return;
    }

    const validRounds = (review.rounds || []).filter((r) => r.name.trim());

    setSaving(true);
    try {
      let finalAppId = selectedAppId;

      if (targetMode === "new") {
        const appRes = await fetch("/api/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            companyName: review.companyName.trim(),
            jobRole: review.jobRole.trim(),
            package: review.package.trim(),
            jobDescription: review.jobDescription.trim(),
            additionalInfo: review.additionalInfo.trim(),
            status: review.applicationStatus || "Applied",
            applicationDate: new Date().toISOString(),
          }),
        });
        const appData = await appRes.json();
        if (!appRes.ok) {
          setSaveError(appData.error || "Failed to create application.");
          return;
        }
        finalAppId = appData.application._id;

        for (const r of validRounds) {
          const roundRes = await fetch(`/api/applications/${finalAppId}/rounds`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: r.name.trim(),
              status: r.status || "Not Started",
              result: r.result || "Pending",
              scheduledAt: buildScheduledIso(r),
              mode: r.mode || "Not Set",
              locationOrMeetingLink: r.meetingLink.trim(),
              instructions: r.instructions.trim(),
            }),
          });
          if (!roundRes.ok) {
            const roundData = await roundRes.json().catch(() => ({}));
            setSaveError(
              roundData.error || `Failed to add round "${r.name}".`
            );
            return;
          }
        }
      } else {
        const patchApp = {};
        if (updateAppStatus && review.applicationStatus) {
          patchApp.status = review.applicationStatus;
        }
        if (updateAppDetails) {
          if (review.package.trim()) patchApp.package = review.package.trim();
          if (review.jobDescription.trim()) {
            patchApp.jobDescription = review.jobDescription.trim();
          }
          if (review.additionalInfo.trim()) {
            patchApp.additionalInfo = review.additionalInfo.trim();
          }
        }

        if (Object.keys(patchApp).length > 0) {
          const patchRes = await fetch(`/api/applications/${selectedAppId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patchApp),
          });
          const patchData = await patchRes.json();
          if (!patchRes.ok) {
            setSaveError(
              patchData.error || "Failed to update application details."
            );
            return;
          }
        }

        if (roundAction === "add_all") {
          for (const r of validRounds) {
            const roundRes = await fetch(
              `/api/applications/${selectedAppId}/rounds`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name: r.name.trim(),
                  status: r.status || "Not Started",
                  result: r.result || "Pending",
                  scheduledAt: buildScheduledIso(r),
                  mode: r.mode || "Not Set",
                  locationOrMeetingLink: r.meetingLink.trim(),
                  instructions: r.instructions.trim(),
                }),
              }
            );
            if (!roundRes.ok) {
              const roundData = await roundRes.json().catch(() => ({}));
              setSaveError(
                roundData.error || `Failed to add round "${r.name}".`
              );
              return;
            }
          }
        } else if (roundAction === "update_one" && selectedRoundId && validRounds[0]) {
          const r = validRounds[0];
          const scheduledAt = buildScheduledIso(r);
          const patchRound = {
            name: r.name.trim(),
            mode: r.mode || "Not Set",
            locationOrMeetingLink: r.meetingLink.trim(),
            instructions: r.instructions.trim(),
            status: r.status || "Not Started",
            result: r.result || "Pending",
          };
          if (scheduledAt) patchRound.scheduledAt = scheduledAt;

          const roundRes = await fetch(`/api/rounds/${selectedRoundId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patchRound),
          });
          const roundData = await roundRes.json();
          if (!roundRes.ok) {
            setSaveError(roundData.error || "Failed to update round.");
            return;
          }
        }
      }

      window.dispatchEvent(new Event("placed:reminders-updated"));
      setSaveSuccess({
        applicationId: finalAppId,
        roundCount: roundAction === "none" ? 0 : validRounds.length,
      });
      setReview(null);
      setEmailText("");
      clearFile();
    } catch (err) {
      setSaveError(err.message || "Network error while saving extracted data.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-slate-900">
          <Sparkles className="h-5 w-5 text-slate-700" />
          <span>AI Email Extraction</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Paste email text or temporarily drop a screenshot/PDF. Extracts company, role, CTC/package, eligibility notes, and every hiring round — processed in memory and discarded immediately.
        </p>
      </div>

      {saveSuccess && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Confirmed changes saved to MongoDB
              {saveSuccess.roundCount > 0
                ? ` (${saveSuccess.roundCount} round${
                    saveSuccess.roundCount === 1 ? "" : "s"
                  })`
                : ""}
              .
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              router.push(`/applications/${saveSuccess.applicationId}`)
            }
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
          >
            Open Application
          </button>
        </div>
      )}

      {/* Step 1: Input */}
      <form
        onSubmit={handleExtract}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <h2 className="text-base font-semibold text-slate-900">
          1. Provide Placement Email / Notice
        </h2>

        {extractError && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{extractError}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="emailText"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Paste Email / JD Text{" "}
            <span className="text-xs font-normal text-slate-400">
              (optional if uploading file)
            </span>
          </label>
          <textarea
            id="emailText"
            rows={5}
            value={emailText}
            onChange={(e) => setEmailText(e.target.value)}
            placeholder="Paste the placement email or drive notice here..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
          />
        </div>

        <div>
          <label
            htmlFor="extractFile"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Temporary Screenshot or PDF{" "}
            <span className="text-xs font-normal text-slate-400">
              (PNG, JPG, WebP, PDF · max 10 MB · discarded after extraction)
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              name="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              onChange={handleFileChange}
              aria-label="Upload temporary email screenshot or PDF"
              className="hidden"
              id="extractFile"
            />
            <label
              htmlFor="extractFile"
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" />
              <span>{file ? "Change file" : "Choose screenshot or PDF"}</span>
            </label>

            {file && (
              <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
                <span className="max-w-[220px] truncate">{file.name}</span>
                <span className="text-slate-400">
                  ({Math.round(file.size / 1024)} KB)
                </span>
                <button
                  type="button"
                  onClick={clearFile}
                  aria-label="Remove file"
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={extracting}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            <span>{extracting ? "Extracting..." : "Extract Details"}</span>
          </button>
        </div>
      </form>

      {/* Step 2: Editable Review Screen */}
      {review && (
        <section className="space-y-6 rounded-xl border border-amber-200 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                2. Review & Confirm Extracted Details
              </h2>
              <p className="mt-0.5 text-xs text-amber-700">
                Nothing has been saved yet. Edit any field or round below and click Confirm & Save.
                {modelUsed ? ` (Extracted via ${modelUsed})` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setReview(null);
                setSaveError("");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Discard</span>
            </button>
          </div>

          {review.summaryNote && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              <span className="font-semibold">Summary:</span> {review.summaryNote}
            </div>
          )}

          {saveError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {/* Application Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Application Details
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Company Name
                </label>
                <input
                  type="text"
                  value={review.companyName}
                  onChange={updateField("companyName")}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Job Role
                </label>
                <input
                  type="text"
                  value={review.jobRole}
                  onChange={updateField("jobRole")}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Package / CTC
                </label>
                <input
                  type="text"
                  value={review.package}
                  onChange={updateField("package")}
                  placeholder="e.g. 5.00 LPA* (incl. ₹80k joining bonus)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Application Status (optional)
                </label>
                <select
                  value={review.applicationStatus}
                  onChange={updateField("applicationStatus")}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                >
                  <option value="">Keep default / unchanged</option>
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Job Description / Overview
              </label>
              <textarea
                rows={2}
                value={review.jobDescription}
                onChange={updateField("jobDescription")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Additional Info (eligibility, bonus, warnings)
              </label>
              <textarea
                rows={2}
                value={review.additionalInfo}
                onChange={updateField("additionalInfo")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* Extracted Hiring Rounds */}
          <div className="space-y-3 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Extracted Hiring Rounds ({review.rounds.length})
              </h3>
              <button
                type="button"
                onClick={addEmptyRound}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Round</span>
              </button>
            </div>

            {review.rounds.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                No specific rounds extracted. Click &ldquo;Add Round&rdquo; if you want to add one manually.
              </p>
            ) : (
              <div className="space-y-3">
                {review.rounds.map((r, index) => (
                  <div
                    key={r._key}
                    className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Round {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeRound(r._key)}
                        aria-label={`Remove round ${index + 1}`}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          Round Name
                        </label>
                        <input
                          type="text"
                          value={r.name}
                          onChange={updateRound(r._key, "name")}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          Mode
                        </label>
                        <select
                          value={r.mode}
                          onChange={updateRound(r._key, "mode")}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                        >
                          {ROUND_MODES.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          Date
                        </label>
                        <input
                          type="date"
                          value={r.roundDate}
                          onChange={updateRound(r._key, "roundDate")}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          Time
                        </label>
                        <input
                          type="time"
                          value={r.roundTime}
                          onChange={updateRound(r._key, "roundTime")}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          Progress Status
                        </label>
                        <select
                          value={r.status}
                          onChange={updateRound(r._key, "status")}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                        >
                          {ROUND_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          Result
                        </label>
                        <select
                          value={r.result}
                          onChange={updateRound(r._key, "result")}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                        >
                          {ROUND_RESULTS.map((resOpt) => (
                            <option key={resOpt} value={resOpt}>
                              {resOpt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          Meeting Link / Location
                        </label>
                        <input
                          type="text"
                          value={r.meetingLink}
                          onChange={updateRound(r._key, "meetingLink")}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          Instructions / Notes
                        </label>
                        <input
                          type="text"
                          value={r.instructions}
                          onChange={updateRound(r._key, "instructions")}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Save Destination */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Save Target
            </div>

            <div className="flex flex-wrap gap-4 text-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  name="targetMode"
                  value="new"
                  checked={targetMode === "new"}
                  onChange={() => setTargetMode("new")}
                />
                <span>Create new application</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  name="targetMode"
                  value="existing"
                  checked={targetMode === "existing"}
                  onChange={() => setTargetMode("existing")}
                />
                <span>Update existing application</span>
              </label>
            </div>

            {targetMode === "existing" && (
              <div className="space-y-3 pt-1">
                <select
                  value={selectedAppId}
                  onChange={(e) => {
                    setSelectedAppId(e.target.value);
                    setSelectedRoundId("");
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                >
                  <option value="">Select an application...</option>
                  {applications.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.companyName} — {a.jobRole}
                    </option>
                  ))}
                </select>

                {selectedApp && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={roundAction}
                      onChange={(e) => setRoundAction(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                    >
                      <option value="add_all">
                        Add all extracted rounds ({review.rounds.length})
                      </option>
                      <option value="update_one">
                        Update one existing round (with Round 1)
                      </option>
                      <option value="none">Do not modify rounds</option>
                    </select>

                    {roundAction === "update_one" && (
                      <select
                        value={selectedRoundId}
                        onChange={(e) => setSelectedRoundId(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                      >
                        <option value="">Select round to update...</option>
                        {(selectedApp.rounds || []).map((r) => (
                          <option key={r._id} value={r._id}>
                            {r.name} ({r.status})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-4 text-xs text-slate-700">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={updateAppDetails}
                      onChange={(e) => setUpdateAppDetails(e.target.checked)}
                    />
                    <span>Update CTC, job description & additional info</span>
                  </label>

                  {review.applicationStatus && (
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={updateAppStatus}
                        onChange={(e) => setUpdateAppStatus(e.target.checked)}
                      />
                      <span>
                        Update status to{" "}
                        <strong>{review.applicationStatus}</strong>
                      </span>
                    </label>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setReview(null);
                setSaveError("");
              }}
              disabled={saving}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{saving ? "Saving..." : "Confirm & Save"}</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
