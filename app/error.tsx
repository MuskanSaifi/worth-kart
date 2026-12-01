"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-lg font-semibold text-foreground">Page load nahi ho payi</p>
      <p className="text-sm text-muted">Thodi der mein dubara try karo.</p>
      <button
        type="button"
        onClick={() => reset()}
        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
      >
        Reload
      </button>
    </div>
  );
}
