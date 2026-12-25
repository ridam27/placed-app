import { Suspense } from "react";
import ApplicationsClient from "@/components/ApplicationsClient";

export default function ApplicationsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading applications...
        </div>
      }
    >
      <ApplicationsClient />
    </Suspense>
  );
}
