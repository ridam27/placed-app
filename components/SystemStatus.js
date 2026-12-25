"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, CheckCircle2, AlertCircle, Server, Database } from "lucide-react";

export default function SystemStatus() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const data = await res.json();
      setStatus({ ...data, httpStatus: res.status });
    } catch (err) {
      setFetchError(err.message || "Unable to reach /api/health");
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const dbConnected = status?.database === "connected";
  const dbNotConfigured = status?.database === "not_configured";

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">System Connection</h2>
          <p className="text-sm text-slate-500">
            Live status from <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">GET /api/health</code>
          </p>
        </div>
        <button
          type="button"
          onClick={checkHealth}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Recheck</span>
        </button>
      </div>

      {fetchError ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{fetchError}</span>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-lg border border-slate-200 p-4">
            <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
              <Server className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Next.js Server & API
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                <span>{loading ? "Checking..." : status?.server === "running" ? "Running" : "Unknown"}</span>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-slate-200 p-4">
            <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
              <Database className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                MongoDB Atlas
              </div>
              {loading ? (
                <div className="mt-1 text-sm font-medium text-slate-500">Checking...</div>
              ) : dbConnected ? (
                <div className="mt-1">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Connected</span>
                  </div>
                  {status?.dbName && (
                    <div className="mt-0.5 text-xs text-slate-500">Database: {status.dbName}</div>
                  )}
                </div>
              ) : (
                <div className="mt-1">
                  <div
                    className={`flex items-center gap-1.5 text-sm font-semibold ${
                      dbNotConfigured ? "text-amber-700" : "text-red-700"
                    }`}
                  >
                    <AlertCircle className="h-4 w-4" />
                    <span>{dbNotConfigured ? "Not configured" : "Connection error"}</span>
                  </div>
                  {status?.message && (
                    <p className="mt-1 text-xs text-slate-600">{status.message}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
