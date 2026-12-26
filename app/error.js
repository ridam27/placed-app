"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

export default function GlobalError({ error, reset }) {
  return (
    <div className="card-surface mx-auto max-w-lg p-8 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-700">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h1 className="mt-4 font-display text-lg font-semibold text-[#141210]">
        Something went wrong
      </h1>
      <p className="mt-1 text-sm text-[#5c574f]">
        {error?.message || "An unexpected error occurred while rendering this page."}
      </p>
      <button
        type="button"
        onClick={() => reset?.()}
        className="btn-primary mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium"
      >
        <RefreshCw className="h-4 w-4" />
        <span>Try again</span>
      </button>
    </div>
  );
}
