import { Suspense } from "react";
import ExtractClient from "@/components/ExtractClient";

export default function ExtractPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading AI extractor...
        </div>
      }
    >
      <ExtractClient />
    </Suspense>
  );
}
