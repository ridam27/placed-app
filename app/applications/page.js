import { Suspense } from "react";
import ApplicationsClient from "@/components/ApplicationsClient";

export default function ApplicationsPage() {
  return (
    <Suspense
      fallback={
        <div className="card-surface mx-auto max-w-6xl p-8 text-center text-sm text-[#8a8377]">
          Loading applications...
        </div>
      }
    >
      <ApplicationsClient />
    </Suspense>
  );
}
