"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

export default function ChatTimeline({ children, newestId, compact = false }: { children: ReactNode; newestId?: string; compact?: boolean }) {
  const timeline = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);

  useLayoutEffect(() => {
    const node = timeline.current;
    if (node && nearBottom.current) node.scrollTop = node.scrollHeight;
  }, [newestId]);

  return (
    <div ref={timeline} role="region" aria-label="Conversation" tabIndex={0}
      className={`overflow-y-auto px-3 py-4 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-brand-primary sm:px-5 ${compact ? "min-h-32 flex-1 overscroll-contain" : "min-h-56 max-h-[32rem] bg-brand-canvas/70"}`}
      onScroll={(event) => {
        const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
        nearBottom.current = scrollHeight - scrollTop - clientHeight < 64;
      }}>
      {children}
    </div>
  );
}
