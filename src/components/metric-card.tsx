import type { ElementType } from "react";

type MetricCardProps = {
  title: string;
  count: string | number;
  icon: ElementType;
  onSelect?: () => void;
  selected?: boolean;
};

export default function MetricCard({ title, count, icon: Icon, onSelect, selected = false }: MetricCardProps) {
  const className = `flex min-w-0 flex-col justify-between gap-2 rounded-2xl border p-2.5 text-left shadow-card sm:gap-3 sm:p-4 ${selected ? "border-brand-primary/30 bg-brand-selected" : "border-brand-border bg-brand-surface"}`;
  const content = (
    <>
      <span className="flex w-full items-center justify-between gap-1.5 sm:gap-2">
        <span className="text-2xl font-bold leading-none tracking-tight tabular-nums text-brand-primary sm:text-3xl">{count}</span>
        <span className={`grid size-7 shrink-0 place-items-center rounded-lg text-brand-primary sm:size-9 ${selected ? "bg-white/80" : "bg-brand-selected"}`}>
          <Icon size={17} aria-hidden="true" />
        </span>
      </span>
      <span className={`min-h-8 min-w-0 text-xs font-semibold leading-snug sm:min-h-0 sm:text-sm ${selected ? "text-brand-primary" : "text-text-secondary"}`}>{title}</span>
    </>
  );

  if (!onSelect) return <div className={className}>{content}</div>;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`${title}, ${count}`}
      aria-pressed={selected}
      className={`${className} transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary ${selected ? "" : "hover:border-brand-primary/25 hover:bg-brand-canvas"}`}
    >
      {content}
    </button>
  );
}
