export default function WorkspaceLoading() {
  return (
    <div role="status" className="mx-auto max-w-7xl space-y-5 py-6 motion-safe:animate-pulse">
      <span className="sr-only">Loading workspace…</span>
      <div aria-hidden="true" className="space-y-3">
        <div className="h-8 w-52 rounded-lg bg-brand-border" />
        <div className="h-4 w-2/5 rounded bg-brand-border" />
      </div>
      <div aria-hidden="true" className="divide-y divide-brand-border rounded-2xl border border-brand-border bg-white px-5">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="flex items-center gap-4 py-6">
            <div className="size-10 rounded-xl bg-brand-selected" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-2/5 rounded bg-brand-border" />
              <div className="h-3 w-3/5 rounded bg-brand-canvas" />
            </div>
            <div className="h-8 w-20 rounded-lg bg-brand-selected" />
          </div>
        ))}
      </div>
    </div>
  );
}
