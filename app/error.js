"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

export default function GlobalError({ error, reset }) {
  return (
    <div className="mx-auto max-w-lg rounded-xl border border-rose-200 bg-white p-8 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-600">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h1 className="mt-4 text-lg font-semibold text-slate-900">
        Something went wrong
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        {error?.message || "An unexpected error occurred while rendering this page."}
      </p>
      <button
        type="button"
        onClick={() => reset?.()}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
      >
        <RefreshCw className="h-4 w-4" />
        <span>Try again</span>
      </button>
    </div>
  );
}
