"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown, ArrowRight, ArrowUp, CalendarDays, ChevronDown, ChevronLeft, ChevronRight,
  MapPin, MessageSquareText, Plus, Search, UsersRound,
} from "lucide-react";
import { campusDay, DashboardEmpty } from "@/components/dashboard-overview";
import { formatEventDateRange } from "@/lib/event-approval";
import { createClient } from "@/lib/supabase/client";
import type { FacultyRequest } from "./queries";
import { dateGroup, schedule } from "./schedule";

type Tab = keyof ReturnType<typeof schedule>["tabs"];
type Row = ReturnType<typeof schedule>["tabs"]["all"][number];
const labels: Record<Tab, string> = {
  all: "All", upcoming: "Upcoming", approved: "Approved", progress: "Awaiting approval",
  past: "Past", closed: "Rejected", drafts: "Drafts", changes: "Needs changes", ongoing: "Ongoing",
};
const statusColors: Record<Row["state"], string> = {
  Ongoing: "bg-indigo-50 text-indigo-800", Approved: "bg-emerald-50 text-emerald-800",
  "Awaiting approval": "bg-blue-50 text-blue-800", "Awaiting VC": "bg-blue-50 text-blue-800",
  "Needs changes": "bg-amber-50 text-amber-800", Rejected: "bg-rose-50 text-rose-800",
  Past: "bg-slate-100 text-slate-600", Draft: "bg-slate-100 text-slate-600",
};
const shortMonth = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("en-IN", { weekday: "long", timeZone: "UTC" });
const pageSize = 8;

function EventDetails({ row }: { row: Row }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] leading-5">
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays size={14} aria-hidden="true" className="shrink-0" />
        {formatEventDateRange(row.start_date, row.end_date)}
      </span>
      {row.venue && <span className="inline-flex min-w-0 items-start gap-1.5 [overflow-wrap:anywhere]">
        <MapPin size={14} aria-hidden="true" className="mt-[3px] shrink-0" />{row.venue}
      </span>}
      {row.event?.status === "OFFICIALLY_APPROVED" && <CommitteeCount key={row.event.id} eventId={row.event.id} />}
    </span>
  );
}

function NextEvent({ row, today }: { row: Row; today: string }) {
  const date = new Date(row.start_date);
  const days = Math.round((date.getTime() - Date.parse(today)) / 86400000);
  return (
    <Link href={`/faculty/events/${row.id}`} className="group relative isolate mt-5 flex overflow-hidden rounded-2xl bg-brand-primary text-white shadow-card hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary">
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#385a9e,transparent_68%)]" />
      <span aria-hidden="true" className="absolute -top-48 -right-12 -z-10 size-[26rem] rounded-full border border-white/10 ring-[32px] ring-white/5" />
      <div className="min-w-0 flex-1 p-5 @min-[32rem]:px-7 @min-[32rem]:py-6">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-blue-100">
          <span className="text-[11px] font-bold uppercase tracking-[0.15em]">Next event</span>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-white">{days === 1 ? "Tomorrow" : `In ${days} days`}</span>
        </div>
        <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight [overflow-wrap:anywhere] @min-[40rem]:text-[28px]">{row.title}</h2>
        <div className="mt-2.5 text-blue-50"><EventDetails row={row} /></div>
        <span className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-sm font-semibold text-brand-primary">
          Open event <ArrowRight size={15} aria-hidden="true" className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
        </span>
      </div>
      <div aria-hidden="true" className="relative hidden w-36 shrink-0 flex-col items-center justify-center border-l border-dashed border-white/30 bg-white/5 @min-[32rem]:flex @min-[48rem]:w-48">
        <span className="absolute -top-2 -left-2 size-4 rounded-full bg-brand-canvas" />
        <span className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-100">{shortMonth.format(date)}</span>
        <span className="my-1 font-heading text-5xl font-bold tracking-tighter">{row.start_date.slice(-2)}</span>
        <span className="text-sm text-blue-100">{weekday.format(date)}</span>
        <span className="absolute -bottom-2 -left-2 size-4 rounded-full bg-brand-canvas" />
      </div>
    </Link>
  );
}

// Only mounted rows need a count. The existing RPC checks ownership and excludes archived teams.
function CommitteeCount({ eventId }: { eventId: string }) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const db = createClient();
    void db.rpc("list_event_committees", { p_event_id: eventId }, { head: true, count: "exact" })
      .abortSignal(controller.signal).then(({ count, error }) => {
        if (!error && !controller.signal.aborted) setCount(count);
      });
    return () => controller.abort();
  }, [eventId]);
  return count === null ? null : (
    <span className="inline-flex items-center gap-1.5">
      <UsersRound size={14} aria-hidden="true" />{count} {count === 1 ? "committee" : "committees"}
    </span>
  );
}

function EventRow({ row }: { row: Row }) {
  const href = `/faculty/events/${row.id}`;
  return (
    <li className="transition-colors hover:bg-[#f6f8fd]">
      <Link href={href} className="group grid grid-cols-[2.75rem_minmax(0,1fr)_1rem] items-center gap-x-3 gap-y-2.5 px-3.5 py-4 no-underline focus-visible:outline-2 focus-visible:-outline-offset-2 @min-[40rem]:grid-cols-[3.5rem_minmax(0,1fr)_10rem_1rem] @min-[40rem]:gap-x-5 @min-[40rem]:px-5 @min-[40rem]:py-5">
        <span aria-hidden="true" className="row-span-2 self-start rounded-xl bg-[#edf1fa] py-2 text-center text-brand-primary @min-[40rem]:row-span-1 @min-[40rem]:self-center">
          <span className="block text-[10px] font-bold uppercase tracking-widest">{shortMonth.format(new Date(row.start_date))}</span>
          <span className="mt-0.5 block text-xl font-bold leading-none tabular-nums @min-[40rem]:text-2xl">{row.start_date.slice(-2)}</span>
        </span>
        <span className="min-w-0 [overflow-wrap:anywhere]">
          <span className="block font-heading text-base font-bold tracking-tight text-[#111e42] @min-[40rem]:text-[17px]">{row.title}</span>
          <span className="mt-1.5 block text-text-secondary"><EventDetails row={row} /></span>
        </span>
        <span className={`col-start-2 row-start-2 inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold @min-[40rem]:col-start-3 @min-[40rem]:row-start-1 ${statusColors[row.state]}`}>
          <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />{row.state}
        </span>
        <ChevronRight className="col-start-3 row-start-1 text-text-secondary motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 @min-[40rem]:col-start-4" size={17} aria-hidden="true" />
      </Link>
      {row.review_note && (row.state === "Needs changes" || row.status === "REJECTED") && (
        <details className="group -mt-2 mr-5 ml-[4.375rem] pb-4 text-sm text-text-secondary @min-[40rem]:ml-24">
          <summary className="flex min-h-8 w-fit cursor-pointer list-none items-center gap-1.5 rounded text-xs font-semibold text-brand-primary hover:text-blue-700 [&::-webkit-details-marker]:hidden">
            <MessageSquareText size={14} aria-hidden="true" /> Dean’s feedback <ChevronDown size={14} aria-hidden="true" className="group-open:rotate-180" />
          </summary>
          <p className="mt-3 whitespace-pre-wrap rounded-xl border border-brand-border bg-white p-3 [overflow-wrap:anywhere]">{row.review_note}</p>
          {row.state === "Needs changes" && <Link className="mt-2 inline-block font-semibold text-brand-primary" href={`${href}/edit`}>Edit request →</Link>}
        </details>
      )}
    </li>
  );
}

export default function MyEvents({ requests }: { requests: FacultyRequest[] }) {
  const params = useSearchParams();
  const query = (params.get("q") ?? "").slice(0, 120);
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (search.current && search.current.value !== query) search.current.value = query;
  }, [query]);
  const today = campusDay.format(new Date());
  const descending = params.get("sort") === "desc";
  const { tabs, next } = schedule(requests, today, query, descending);
  const selected = params.get("status") ?? params.get("date");
  const defaultTab = query.trim() ? "all" : "upcoming";
  const active: Tab = selected && Object.hasOwn(labels, selected) ? selected as Tab : defaultTab;
  const keys: Tab[] = ["all", "upcoming", "approved", "progress", "past", "closed"];
  if (tabs.drafts.length) keys.push("drafts");
  if (!keys.includes(active)) keys.push(active);
  const featured = active === "upcoming" ? next : undefined;
  const rows = tabs[active].filter(row => row.id !== featured?.id);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.max(1, Math.min(pages, Number.parseInt(params.get("page") ?? "", 10) || 1));
  const groups = new Map<string, Row[]>();
  for (const row of rows.slice((page - 1) * pageSize, page * pageSize)) {
    const group = dateGroup(row.start_date, today);
    const list = groups.get(group);
    if (list) list.push(row);
    else groups.set(group, [row]);
  }

  function update(changes: { q?: string; status?: Tab; desc?: boolean; page?: number }) {
    const next = new URLSearchParams();
    const text = changes.q ?? query;
    const tab = changes.status ?? (changes.q === undefined ? active : null);
    if (text) next.set("q", text);
    if (tab && tab !== (text.trim() ? "all" : "upcoming")) next.set("status", tab);
    if (changes.desc ?? descending) next.set("sort", "desc");
    if (changes.page && changes.page > 1) next.set("page", String(changes.page));
    const url = next.size ? `/faculty/events?${next}` : "/faculty/events";
    if (changes.q !== undefined) window.history.replaceState(null, "", url);
    else if (url !== location.pathname + location.search) window.history.pushState(null, "", url);
  }

  return (
    <div className="@container mx-auto max-w-6xl py-2 text-brand-primary sm:py-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111e42] sm:text-3xl">My Events</h1>
          <p className="mt-1.5 hidden text-sm text-text-secondary @min-[26rem]:block">Track approvals, manage upcoming events and review past requests.</p>
        </div>
        <Link href="/faculty/request" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-hover">
          <Plus size={17} aria-hidden="true" />New event
        </Link>
      </header>

      <div className="mt-6 flex items-center justify-between gap-2">
        <label className="flex min-h-11 min-w-0 max-w-md flex-1 items-center gap-2.5 rounded-xl border border-brand-border bg-white px-3.5 text-text-secondary shadow-card focus-within:border-brand-primary focus-within:ring-2 focus-within:ring-brand-primary/10">
          <Search size={16} aria-hidden="true" className="shrink-0" />
          <input ref={search} type="search" aria-label="Search events by name or venue" placeholder="Search events or venues" defaultValue={query}
            onChange={e => update({ q: e.target.value })} maxLength={120} className="w-full min-w-0 bg-transparent py-2 text-sm text-brand-primary outline-none placeholder:text-text-secondary" />
        </label>
        <button type="button" onClick={() => update({ desc: !descending })} aria-label={descending ? "Sort by date, earliest first" : "Sort by date, latest first"}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 text-sm font-semibold shadow-card hover:bg-brand-selected">
          <span className="hidden @min-[28rem]:inline">{descending ? "Latest first" : "Earliest first"}</span>
          <span className="@min-[28rem]:hidden">Date</span>
          {descending ? <ArrowDown size={15} /> : <ArrowUp size={15} />}
        </button>
      </div>
      <nav aria-label="Filter events" className="mt-4 flex flex-wrap gap-1.5 @min-[49rem]:gap-x-5 @min-[49rem]:border-b @min-[49rem]:border-brand-border">
        {keys.map(key => (
          <button type="button" key={key} aria-pressed={active === key} onClick={() => update({ status: key })}
            className="group flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-text-secondary hover:text-brand-primary aria-pressed:bg-brand-selected aria-pressed:font-semibold aria-pressed:text-brand-primary @min-[49rem]:rounded-none @min-[49rem]:border-b-2 @min-[49rem]:border-transparent @min-[49rem]:px-0 @min-[49rem]:py-3 @min-[49rem]:text-sm @min-[49rem]:aria-pressed:border-brand-primary @min-[49rem]:aria-pressed:bg-transparent">
            {labels[key]} <span className="min-w-5 rounded-md bg-brand-selected px-1.5 text-center text-[11px] font-semibold leading-5 tabular-nums group-aria-pressed:bg-brand-primary group-aria-pressed:text-white">{tabs[key].length}</span>
          </button>
        ))}
      </nav>

      <span role="status" className="sr-only">{tabs[active].length} events in {labels[active]}</span>
      {featured && page === 1 && <NextEvent row={featured} today={today} />}
      {[...groups].map(([label, events]) => (
        <section key={label} className="mt-6" aria-label={label}>
          <h2 className="mb-2.5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.12em] text-text-secondary after:h-px after:flex-1 after:bg-brand-border">{label}</h2>
          <ul className="divide-y divide-brand-border overflow-hidden rounded-2xl border border-brand-border bg-white shadow-card">{events.map(row => <EventRow key={row.id} row={row} />)}</ul>
        </section>
      ))}
      {!tabs[active].length && (
        <div className="mt-6 overflow-hidden rounded-xl border border-brand-border bg-white">
          <DashboardEmpty icon={CalendarDays} title={!requests.length ? "No events yet" : query.trim() ? "No matching events" : active === "upcoming" ? "No upcoming events" : "No events in this view"}
            action={query.trim() ? <button type="button" className="font-semibold text-brand-primary" onClick={() => update({ q: "" })}>Clear search</button>
              : requests.length ? <button type="button" className="font-semibold text-brand-primary" onClick={() => update({ status: "all" })}>View all events</button>
              : undefined}>
            {!requests.length ? "Select New event to send your first request." : "Try another tab or search by event name or venue."}
          </DashboardEmpty>
        </div>
      )}
      {pages > 1 && <nav aria-label="Event pages" className="mt-5 flex items-center justify-center gap-4 text-sm">
        <button aria-label="Previous page" disabled={page === 1} onClick={() => update({ page: page - 1 })} className="rounded-lg p-3 hover:bg-brand-selected disabled:opacity-40"><ChevronLeft size={16} /></button>
        {page} / {pages}
        <button aria-label="Next page" disabled={page === pages} onClick={() => update({ page: page + 1 })} className="rounded-lg p-3 hover:bg-brand-selected disabled:opacity-40"><ChevronRight size={16} /></button>
      </nav>}
    </div>
  );
}
