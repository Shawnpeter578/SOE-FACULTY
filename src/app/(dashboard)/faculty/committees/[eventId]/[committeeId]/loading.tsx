export default function LoadingCommittee() {
  return (
    <div role="status" className="col-span-full grid min-h-64 place-items-center rounded-2xl border border-brand-border bg-white text-sm text-text-secondary @min-[42rem]:col-start-2 @min-[42rem]:col-end-[-1]">
      <span className="flex items-center gap-2">
        <span className="size-4 rounded-full border-2 border-brand-primary border-t-transparent motion-safe:animate-spin" />
        Opening committee…
      </span>
    </div>
  );
}
