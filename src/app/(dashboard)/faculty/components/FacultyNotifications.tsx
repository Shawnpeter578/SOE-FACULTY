"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useReadActivity } from "@/components/notification-state";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Bell, Check, CircleAlert, FileText, X } from "lucide-react";
import { formatApprovalTime } from "@/lib/event-approval";
import type { FacultyNotification, FacultyNotificationFeed } from "../notifications/notification-items";

const emptyItems: FacultyNotification[] = [];
type View = "recent" | "all";
type FeedState = { status: "loading" } | { status: "error" } | { status: "ready"; data: FacultyNotificationFeed };
type NotificationsContextValue = {
  recent: FeedState;
  isUnread: (item: FacultyNotification) => boolean;
  markRead: (items: FacultyNotification[]) => void;
  unread: number;
  open: (anchor: HTMLButtonElement, view?: View) => void;
  expanded: boolean;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

function positionPopover(anchor: HTMLButtonElement): CSSProperties {
  const { right, top, bottom } = anchor.getBoundingClientRect();
  const width = Math.min(384, window.innerWidth - 24);
  const below = window.innerHeight - bottom - 20;
  const above = top - 20;
  const showAbove = below < 240 && above > below;
  return {
    width,
    right: Math.max(12, Math.min(window.innerWidth - right, window.innerWidth - width - 12)),
    ...(showAbove ? { bottom: window.innerHeight - top + 8 } : { top: bottom + 8 }),
    maxHeight: Math.max(0, Math.min(480, showAbove ? above : below)),
  };
}

async function loadFeed(view: View, scope: string, signal: AbortSignal): Promise<FacultyNotificationFeed> {
  const response = await fetch(`/faculty/notifications?view=${view}&${scope}`, {
    cache: "no-store", signal: AbortSignal.any([signal, AbortSignal.timeout(view === "all" ? 30000 : 12000)]),
  });
  if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Unable to load notifications.");
  }
  return response.json();
}

function useNotifications() {
  const state = useContext(NotificationsContext);
  if (!state) throw new Error("Faculty notifications require the faculty workspace.");
  return state;
}

export function FacultyNotifications({ children, facultyId, coFaculty }: { children: ReactNode; facultyId: string; coFaculty: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const workspace = coFaculty ? "co-faculty" : "faculty";
  const { isUnread, markRead } = useReadActivity(facultyId, workspace);
  const eventId = pathname.match(/^\/faculty\/committees\/([a-f0-9-]+)/i)?.[1];
  const scope = `workspace=${workspace}${eventId ? "&event=" + eventId : ""}`;
  const inCommittee = /\/committees\/.+/.test(pathname);
  const editing = /\/(request|edit|profile|decision)$/.test(pathname);
  const intervalMs = inCommittee || pathname.startsWith("/faculty/events/") ? 10000 : 20000;
  const previous = useRef<{ scope: string; version: string; firstAt: number } | null>(null);
  const [notice, setNotice] = useState<FacultyNotification | null>(null);
  const popover = useRef<HTMLDivElement>(null);
  const recentRequest = useRef<AbortController | null>(null);
  const [recent, setRecent] = useState<FeedState>({ status: "loading" });
  const [all, setAll] = useState<FeedState>({ status: "loading" });
  const [view, setView] = useState<View>("recent");
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [position, setPosition] = useState<CSSProperties>({});

  const refreshRecent = useCallback(async () => {
    if (recentRequest.current || document.hidden || !navigator.onLine) return;
    const request = new AbortController();
    recentRequest.current = request;
    try {
      const data = await loadFeed("recent", scope, request.signal);
      if (request.signal.aborted) return;
      if (data.facultyId !== facultyId) {
        router.refresh();
        return;
      }
      const last = previous.current;
      const first = data.items[0];
      if (last?.scope === scope && last.version === data.version) return;
      previous.current = { scope, version: data.version, firstAt: first ? Date.parse(first.at) : 0 };
      setRecent({ status: "ready", data });
      if (last?.scope === scope && !editing) {
        if (first && Date.parse(first.at) > last.firstAt && !inCommittee) setNotice(first);
        router.refresh();
      }
    } catch {
      if (!request.signal.aborted) setRecent((current) => current.status === "ready" ? current : { status: "error" });
    } finally {
      if (recentRequest.current === request) recentRequest.current = null;
    }
  }, [scope, facultyId, editing, inCommittee, router]);

  useEffect(() => {
    let lastCheck = 0;
    function check() {
      if (document.hidden || !navigator.onLine || Date.now() - lastCheck < 1500) return;
      lastCheck = Date.now();
      void refreshRecent();
    }
    check();
    const timer = window.setInterval(check, intervalMs);
    window.addEventListener("focus", check);
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", check);
      recentRequest.current?.abort();
      recentRequest.current = null;
    };
  }, [refreshRecent, intervalMs]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 8000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const version = recent.status === "ready" ? recent.data.version : null;
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!anchor || view !== "all") return;
    const request = new AbortController();
    loadFeed("all", scope, request.signal).then((data) => {
      if (!request.signal.aborted && data.facultyId === facultyId) setAll({ status: "ready", data });
    }).catch(() => {
      if (!request.signal.aborted) setAll({ status: "error" });
    });
    return () => request.abort();
  }, [anchor, view, scope, facultyId, version, retry]);

  function selectView(next: View) {
    setView(next);
    if (next === "all" && all.status === "error") {
      setAll({ status: "loading" });
      setRetry((value) => value + 1);
    }
    if (next === "recent" && recent.status === "error") void refreshRecent();
  }

  const close = useCallback((restoreFocus = false) => {
    setAnchor(null);
    if (restoreFocus) anchor?.focus({ preventScroll: true });
  }, [anchor]);

  useEffect(() => {
    if (!anchor) return;
    popover.current?.focus({ preventScroll: true });

    function onPointerDown(event: Event) {
      if (event.target instanceof Node && !popover.current?.contains(event.target) && !anchor?.contains(event.target)) close();
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close(true);
    }
    function updatePosition(event: Event) {
      if (event.target instanceof Node && popover.current?.contains(event.target)) return;
      const rect = anchor?.getBoundingClientRect();
      if (!anchor || !rect?.height || rect.bottom <= 0 || rect.top >= window.innerHeight) close();
      else setPosition(positionPopover(anchor));
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("focusin", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [anchor, close]);

  function open(trigger: HTMLButtonElement, next: View = "recent") {
    if (anchor === trigger) {
      close(true);
      return;
    }
    setNotice(null);
    setPosition(positionPopover(trigger));
    selectView(next);
    setAnchor(trigger);
  }

  const feed = view === "recent" ? recent : all;
  const items = feed.status === "ready" ? feed.data.items : [];
  const recentItems = recent.status === "ready" ? recent.data.items : emptyItems;
  const unread = recentItems.filter(isUnread).length;
  const current = pathname + (params.get("view") === "files" ? "?view=files" : "");

  useEffect(() => {
    const viewed = recentItems.filter((item) => isUnread(item) && (item.href ?? `/faculty/events/${item.proposalId}`) === current);
    if (viewed.length) markRead(viewed);
  }, [recentItems, current, isUnread, markRead]);

  return (
    <NotificationsContext.Provider value={{ recent, unread, isUnread, markRead, open, expanded: Boolean(anchor) }}>
      {children}
      {notice && !anchor && !editing && !inCommittee && isUnread(notice) && (
        <aside role="status" className="workspace-enter fixed inset-x-4 bottom-24 z-40 flex items-start gap-2 rounded-2xl border border-brand-border bg-white p-3 shadow-lg sm:left-auto sm:w-96 lg:bottom-6">
          <Link href={notice.href ?? `/faculty/events/${notice.proposalId}`} onClick={() => markRead([notice])} className="min-w-0 flex-1 rounded-xl p-2 hover:bg-brand-canvas">
            <p className="truncate text-sm font-semibold text-brand-primary">{notice.title}</p>
            <p className="mt-1 line-clamp-2 text-xs text-text-secondary">{notice.message}</p>
          </Link>
          <button type="button" aria-label="Dismiss notification" className="rounded-lg p-2 hover:bg-brand-selected" onClick={() => setNotice(null)}><X size={16} /></button>
        </aside>
      )}
      {anchor && <div ref={popover} id="faculty-notification-popover" role="dialog" tabIndex={-1} aria-labelledby="faculty-notifications-title" style={position} className="fixed z-[60] flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-lg outline-none">
        <div className="shrink-0 border-b border-slate-100 px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="faculty-notifications-title" className="text-base font-bold text-brand-primary">Notifications</h2>
            <button type="button" onClick={() => close(true)} aria-label="Close notifications" className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"><X size={16} aria-hidden="true" /></button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div role="group" aria-label="Notification view" className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(["recent", "all"] as const).map((option) => <button type="button" key={option} aria-pressed={view === option} onClick={() => { if (view !== option) selectView(option); }} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${view === option ? "bg-white text-brand-primary shadow-sm" : "text-slate-600 hover:text-brand-primary"}`}>{option === "recent" ? "Recent" : "All"}</button>)}
            </div>
            {items.some(isUnread) && <button type="button" onClick={() => markRead(items, true)} className="text-xs font-semibold text-brand-primary hover:underline">Mark all as read</button>}
          </div>
        </div>
        <div className="min-h-0 overflow-y-auto px-2 py-1">
          {feed.status === "loading" ? <p role="status" className="px-3 py-8 text-center text-sm text-slate-600">Loading notifications…</p>
            : feed.status === "error" ? <div className="px-3 py-8 text-center text-sm text-slate-600"><p role="alert">Could not load notifications.</p><button type="button" onClick={() => selectView(view)} className="mt-2 font-semibold text-brand-primary hover:underline">Try again</button></div>
            : items.length ? <ul className="divide-y divide-slate-100">{items.map((item) => <NotificationRow key={item.id} item={item} unread={isUnread(item)} onSelect={() => { markRead([item]); close(); }} />)}</ul>
            : <p className="px-3 py-8 text-center text-sm text-slate-600">You’re all caught up.</p>}
        </div>
      </div>}
    </NotificationsContext.Provider>
  );
}

export function FacultyNotificationButton({ className = "" }: { className?: string }) {
  const { unread, open, expanded } = useNotifications();
  return (
    <button type="button" aria-haspopup="dialog" aria-expanded={expanded} aria-controls={expanded ? "faculty-notification-popover" : undefined} aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} onClick={(event) => open(event.currentTarget)} className={`relative flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-surface text-brand-primary transition-colors hover:bg-brand-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary aria-expanded:bg-brand-selected ${className}`}>
      <Bell size={20} aria-hidden="true" />
      {unread > 0 && <span className="workspace-enter absolute -right-1 -top-1 grid size-5 place-items-center rounded-full border-2 border-white bg-brand-primary text-[10px] font-bold text-white" aria-hidden="true">{unread}</span>}
    </button>
  );
}

export function FacultyNotificationPreview({ className }: { className: string }) {
  const { recent, isUnread, markRead, open } = useNotifications();
  return (
    <section className={className} aria-labelledby="faculty-recent-notifications">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="faculty-recent-notifications" className="text-base font-bold tracking-tight text-slate-900">Recent notifications</h3>
        <button type="button" aria-haspopup="dialog" onClick={(event) => open(event.currentTarget, "all")} className="text-xs font-semibold text-brand-primary hover:underline">View all</button>
      </div>
      {recent.status === "loading" ? <p className="mt-3 text-sm text-slate-600">Loading notifications…</p>
        : recent.status === "error" ? <p className="mt-3 text-sm text-slate-600">Notifications are temporarily unavailable.</p>
        : recent.data.items.length ? <ul className="mt-2 divide-y divide-slate-100">{recent.data.items.slice(0, 3).map((item) => <NotificationRow key={item.id} item={item} unread={isUnread(item)} onSelect={() => markRead([item])} compact />)}</ul>
        : <p className="mt-3 text-sm text-slate-600">You’re all caught up.</p>}
    </section>
  );
}

function NotificationRow({ item, unread, compact = false, onSelect }: { item: FacultyNotification; unread: boolean; compact?: boolean; onSelect?: () => void }) {
  const Icon = item.tone === "positive" ? Check : item.tone === "attention" ? CircleAlert : FileText;
  return (
    <li>
      <Link href={item.href ?? `/faculty/events/${item.proposalId}`} onClick={onSelect} className="flex items-start gap-2.5 rounded-lg px-2 py-3 transition-colors hover:bg-slate-50">
        <span aria-hidden="true" className={`flex size-7 shrink-0 items-center justify-center rounded-full ${item.tone === "positive" ? "bg-emerald-50 text-emerald-800" : item.tone === "attention" ? "bg-amber-50 text-amber-800" : "bg-brand-selected text-brand-primary"}`}><Icon size={15} /></span>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm font-semibold text-slate-900">{item.title}</span>
          <span className="mt-0.5 block text-xs text-slate-600">{item.message}</span>
          {!compact && item.note && <span className="mt-1 line-clamp-2 break-words text-xs text-slate-600">{item.note}</span>}
          <time dateTime={item.at} className="mt-1 block text-xs text-slate-500">{formatApprovalTime(item.at)}</time>
        </span>
        {unread && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-primary" aria-label="Unread" />}
      </Link>
    </li>
  );
}
