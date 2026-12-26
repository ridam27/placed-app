import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card-surface mx-auto max-w-lg p-10 text-center">
      <p className="font-mono-num text-xs font-semibold uppercase tracking-[0.14em] text-[#8a8377]">
        404
      </p>
      <h1 className="mt-2 font-display text-2xl font-semibold text-[#141210]">
        Page not found
      </h1>
      <p className="mt-1.5 text-sm text-[#5c574f]">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link
        href="/"
        className="btn-primary mt-6 inline-flex items-center rounded-xl px-4 py-2 text-sm font-medium"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
