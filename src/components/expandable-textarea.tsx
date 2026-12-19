"use client";

import { Maximize2, Minimize2 } from "lucide-react";
import { useRef, useState, type ComponentPropsWithoutRef } from "react";

type Props = ComponentPropsWithoutRef<"textarea"> & {
  id: string;
  label: string;
};

export default function ExpandableTextarea({ id, label, className, rows, ...props }: Props) {
  const [expanded, setExpanded] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const Icon = expanded ? Minimize2 : Maximize2;
  const action = expanded ? "Collapse" : "Expand";

  function toggle() {
    if (input.current) {
      // A manual resize leaves an inline height that overrides automatic sizing.
      input.current.style.removeProperty("height");
      input.current.focus({ preventScroll: true });
    }
    setExpanded(!expanded);
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <label htmlFor={id} className="text-sm font-semibold">{label}</label>
        <button type="button" aria-controls={id} aria-expanded={expanded}
          aria-label={`${action} ${label.replace(/\s*\*$/, "")}`}
          onClick={toggle} disabled={props.disabled}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-brand-primary hover:bg-brand-selected focus-visible:outline-2 focus-visible:outline-brand-primary">
          <Icon size={14} aria-hidden="true" />{action}
        </button>
      </div>
      <textarea {...props} ref={input} id={id} rows={expanded ? 12 : rows}
        className={`${className ?? ""} block ${expanded ? "field-sizing-content min-h-56 resize-none" : "resize-y"}`} />
    </div>
  );
}
