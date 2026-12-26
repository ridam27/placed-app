import { Suspense } from "react";
import ExtractClient from "@/components/ExtractClient";

export default function ExtractPage() {
  return (
    <Suspense
      fallback={
        <div className="card-surface mx-auto max-w-4xl p-8 text-center text-sm text-[#8a8377]">
          Loading AI extractor...
        </div>
      }
    >
      <ExtractClient />
    </Suspense>
  );
}
