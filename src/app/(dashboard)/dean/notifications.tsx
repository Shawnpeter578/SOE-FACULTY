"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CheckCheck, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatApprovalTime } from "@/lib/event-approval";
import type { DeanActivity } from "./activity-key";
import { useReadActivity } from "@/components/notification-state";
import { getStatusLabel } from "../faculty/events/event-status";

export function activityLabel(status: string) {
  if (status === "REPORT_RECEIVED") return "Event report received";
  if (status === "OFFICIALLY_APPROVED") return "VC-signed letter received";
  if (status === "SUBMITTED") return "New request received";
  if (status === "APPROVED_BY_DEAN") return "Dean approval recorded";
  if (status === "REJECTED") return "Request closed";
  return getStatusLabel(status);
}

export default function DeanNotifications({ deanId, activity }: { deanId: string; activity: DeanActivity[] }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const { isUnread, markRead } = useReadActivity(deanId);
  const unread = activity.filter(isUnread).length;
  const pathname = usePathname();

  useEffect(() => {
    const viewed = activity.filter((item) => item.href.split("#")[0] === pathname && isUnread(item));
    if (viewed.length) markRead(viewed);
  }, [activity, isUnread, markRead, pathname]);

  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  function close() {
    setOpen(false);
    bell.current?.focus();
  }

  return (
    <div ref={panel} className="relative" onKeyDown={(event) => {
      if (event.key === "Escape" && open) close();
    }}>
      <button ref={bell} type="button" onClick={() => setOpen(!open)} aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} aria-expanded={open} aria-controls={open ? "dean-notifications" : undefined}
        className="relative flex size-11 items-center justify-center rounded-xl border border-brand-border bg-brand-surface text-brand-primary hover:bg-brand-selected aria-expanded:bg-brand-selected">
        <Bell size={20} aria-hidden="true" />
        {unread > 0 && <span aria-hidden="true" className="workspace-enter absolute -right-1 -top-1 grid size-5 place-items-center rounded-full border-2 border-white bg-brand-primary text-[10px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <section id="dean-notifications" aria-label="Recent activity" className="workspace-enter fixed inset-x-3 top-20 z-40 flex max-h-[calc(100dvh-7rem)] flex-col rounded-2xl border border-brand-border bg-brand-surface shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+0.5rem)] sm:w-96">
          <div className="flex items-center gap-2 border-b border-brand-border px-4 py-3">
            <h2 className="mr-auto font-bold text-brand-primary">Notifications</h2>
            {unread > 0 && <button type="button" onClick={() => { markRead(activity, true); bell.current?.focus(); }} className="inline-flex items-center gap-1 rounded-lg p-1.5 text-xs font-semibold text-brand-primary hover:bg-brand-selected">
              <CheckCheck size={15} aria-hidden="true" />Mark all read
            </button>}
            <button type="button" onClick={close} aria-label="Close notifications" className="rounded-lg p-1.5 text-brand-primary hover:bg-brand-selected"><X size={17} aria-hidden="true" /></button>
          </div>
          {activity.length ? <ul className="min-h-0 space-y-1 overflow-y-auto overscroll-contain p-2">
            {activity.map((item) => (
              <li key={item.id}>
                <Link href={item.href} onClick={() => { markRead([item]); setOpen(false); }} className="flex items-center gap-2 rounded-xl px-2 py-3 hover:bg-brand-canvas focus-visible:bg-brand-canvas">
                  <span className={`size-2 shrink-0 rounded-full ${isUnread(item) ? "bg-brand-primary" : ""}`}>{isUnread(item) && <span className="sr-only">Unread</span>}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-text-secondary">{activityLabel(item.status)}</span>
                    <span className="my-1 line-clamp-2 break-words text-sm font-semibold text-brand-primary">{item.title}</span>
                    <time dateTime={item.at} className="block text-xs text-text-secondary">{formatApprovalTime(item.at)}</time>
                  </span>
                  <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-text-secondary" />
                </Link>
              </li>
            ))}
          </ul> : <p className="p-6 text-center text-sm text-text-secondary">No recent activity.</p>}
        </section>
      )}
    </div>
  );
}
