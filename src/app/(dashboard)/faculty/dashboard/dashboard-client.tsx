
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import StatCard from "@/components/metric-card";
import { campusDay, DashboardEmpty, DashboardIntro, dashboardHeroLink, dashboardPanel, dashboardTextLink } from "@/components/dashboard-overview";
import { formatEventDateRange } from "@/lib/event-approval";
import { FacultyNotificationPreview } from "../components/FacultyNotifications";
import { getStatusLabel, getStatusStyle } from "../events/event-status";
import {
  Calendar,
  Clock,
  Info,
  CalendarCheck,
  Archive,
  ClipboardList,
  UsersRound,
  UserRound,
  ChevronDown,
  ChevronRight,
  Check,
  ArrowRight,
  MapPin,
  Plus,
  X,
} from "lucide-react";

import { eventProgress, stages } from "./tracking";

const dashboardEventBatchSize = 5;
const filterLabels = {
  all: "All",
  pending: "Awaiting approval",
  approved: "Approved",
  rejected: "Rejected",
  past: "Past",
  ongoing: "Ongoing",
};
type EventFilter = keyof typeof filterLabels;
const trackingFilters: EventFilter[] = ["all", "pending", "approved", "rejected", "past"];

interface DashboardProposal {
  id: string;
  title: string;
  venue: string;
  start_date: string;
  end_date: string;
  status: string;
  review_note: string | null;
  estimated_budget: number | null;
  created_at: string;
}

interface DashboardEvent {
  id: string;
  proposal_id: string;
  title: string;
  venue: string;
  start_date: string;
  end_date: string;
  status: string;
  vc_note: string | null;
  reportSent?: boolean;
  letter_printed_at: string | null;
}

interface DashboardProps {
  profile: {
    fullName: string;
  };
  proposals: DashboardProposal[];
  events: DashboardEvent[];
}

interface EventItem {
  id: string;
  proposalId: string;
  month: string;
  day: string;
  startDate: string;
  endDate: string;
  title: string;
  dateStr: string;
  location: string;
  status: string;
  note?: string | null;
  reportSent?: boolean;
  canRecordDecision?: boolean;
}

const dashboardCard = `${dashboardPanel} p-4 sm:p-5`;


function PipelineBar({ progress }: { progress: ReturnType<typeof eventProgress> }) {
  const { step, complete, stopped, message } = progress;
  const MessageIcon = complete ? Check : Info;
  return (
    <div className="@container mt-4 rounded-2xl bg-brand-canvas px-3 py-4 sm:px-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-text-secondary">Approval progress</p>
        <p className="text-xs font-semibold text-brand-primary">{complete ? "5 of 5 complete" : `Step ${step} of 5`}</p>
      </div>
      <ol aria-label="Approval progress" className="mt-3.5 grid grid-cols-5">
        {stages.map((label, index) => {
          const active = !complete && index + 1 === step;
          const done = complete || index + 1 < step;
          const color = done ? "border-emerald-600 bg-emerald-600" : !active ? "border-[#9aafd5] bg-white"
            : stopped ? "border-red-500 bg-red-500" : "border-brand-primary bg-brand-primary ring-[3px] ring-brand-border";
          return (
            <li key={label} aria-current={active ? "step" : undefined} className="relative flex min-w-0 flex-col items-center text-center">
              {index > 0 && <span aria-hidden="true" className={`absolute top-[9px] right-1/2 h-0.5 w-full ${done ? "bg-emerald-500" : "bg-[#d5dff0]"}`} />}
              <span aria-hidden="true" className={`relative z-[1] grid size-5 place-items-center rounded-full border-[1.5px] text-white outline-2 outline-brand-canvas ${color}`}>
                {done ? <Check size={12} strokeWidth={3} /> : active && (stopped ? <X size={12} strokeWidth={3} /> : <span className="size-1.5 rounded-full bg-white" />)}
              </span>
              <span className={`mt-1.5 text-[10px] leading-tight @min-[25rem]:text-xs ${active || done ? "font-semibold text-brand-primary" : "text-text-secondary"}`}>
                <span className="hidden @min-[25rem]:inline">{label}</span>
                <span className="@min-[25rem]:hidden">{["Dean", "VC", "Teams", "Event", "Reports"][index]}</span>
                {done && <span className="sr-only">, complete</span>}
              </span>
              {active && <span className="mt-0.5 text-[10px] leading-tight text-text-secondary">{stopped ? "Stopped" : step <= 2 ? "In review" : "Current"}</span>}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-text-secondary">
        <MessageIcon size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span className="line-clamp-2 [overflow-wrap:anywhere]">{message}</span>
      </p>
    </div>
  );
}

function EventCard({ event, today }: { event: EventItem; today: string }) {
  const progress = eventProgress(event, today);
  const declined = progress.stopped;
  const approved = event.status === "APPROVED_BY_DEAN" || event.status === "OFFICIALLY_APPROVED";
  const StatusIcon = declined ? X : approved ? Check : Clock;
  const extraDays = Math.round((Date.parse(event.endDate) - Date.parse(event.startDate)) / 86400000);
  const detailHref = `/faculty/events/${event.proposalId}`;

  return (
    <article className={`${dashboardCard} workspace-enter relative transition-colors hover:bg-[#f8faff] hover:border-[#cbd6eb]`}>
      <Link
        href={detailHref}
        className="after:absolute after:inset-0 grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-xl no-underline hover:no-underline focus:no-underline active:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary sm:gap-4"
      >
        <div className="text-center" aria-hidden="true">
          <div className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-brand-selected py-2.5 text-brand-primary sm:w-14">
            <span className="text-[10px] font-bold uppercase tracking-wider sm:text-xs">{event.month}</span>
            <span className="mt-0.5 text-xl font-bold leading-none tabular-nums sm:text-2xl">{event.day}</span>
          </div>
          {extraDays > 0 && <span className="mt-1 block text-[11px] text-text-secondary">+{extraDays} {extraDays === 1 ? "day" : "days"}</span>}
        </div>

        <div className="min-w-0 sm:pt-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h3 className="min-w-0 text-base font-bold leading-snug tracking-tight text-brand-primary [overflow-wrap:anywhere] sm:text-lg">
              {event.title}
            </h3>
            <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(event.status)}`}>
              <StatusIcon size={14} className="shrink-0" aria-hidden="true" />
              <span>{progress.complete ? "Completed" : declined ? "Rejected" : getStatusLabel(event.status)}</span>
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-text-secondary">
            <span className="inline-flex items-start gap-1.5">
              <Calendar size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              {event.dateStr}
            </span>
            {event.location && (
              <span className="inline-flex min-w-0 items-start gap-1.5 [overflow-wrap:anywhere]">
                <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span className="min-w-0">{event.location}</span>
              </span>
            )}
          </div>
        </div>

        <span className="mt-2 flex size-7 items-center justify-center rounded-full border border-brand-border bg-brand-canvas text-brand-primary sm:size-9">
          <ChevronRight size={17} aria-hidden="true" />
        </span>
      </Link>

      <PipelineBar progress={progress} />

      {event.canRecordDecision && (
        <Link href={`${detailHref}/decision`} className="relative mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-primary px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-hover">
          Record VC decision <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}

      {event.status === "CHANGES_REQUESTED" && (
        <Link
          href={`${detailHref}/edit`}
          className="relative mt-3 inline-flex min-h-10 items-center gap-2 rounded-full bg-warning-bg px-3.5 py-2 text-sm font-semibold text-amber-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          Review feedback and make changes <ArrowRight size={15} className="shrink-0" aria-hidden="true" />
        </Link>
      )}
    </article>
  );
}

function formatDate(dateString: string) {
  const date = new Date(`${dateString}T00:00:00`);

  return {
    month: date.toLocaleString("en-IN", { month: "short" }),
    day: String(date.getDate()).padStart(2, "0"),
  };
}

export default function DashboardClient({
  profile,
  proposals,
  events,
}: DashboardProps) {
  const [visibleCount, setVisibleCount] = useState(dashboardEventBatchSize);
  const dashboardEvents = useMemo<EventItem[]>(() => {
    const requestedAt = new Map(proposals.map((proposal) => [proposal.id, proposal.created_at]));
    const proposalItems: EventItem[] = proposals.map((proposal) => {
      const date = formatDate(proposal.start_date);

      return {
        id: proposal.id,
        proposalId: proposal.id,
        month: date.month,
        day: date.day,
        startDate: proposal.start_date,
        endDate: proposal.end_date,
        title: proposal.title,
        dateStr: formatEventDateRange(
          proposal.start_date,
          proposal.end_date
        ),
        location: proposal.venue,
        status: proposal.status,
        note: proposal.review_note,
      };
    });

    const officialEventItems: EventItem[] = events.map((event) => {
      const date = formatDate(event.start_date);

      return {
        id: event.id,
        proposalId: event.proposal_id,
        month: date.month,
        day: date.day,
        startDate: event.start_date,
        endDate: event.end_date,
        title: event.title,
        dateStr: formatEventDateRange(
          event.start_date,
          event.end_date
        ),
        location: event.venue,
        status: event.status,
        note: event.vc_note,
        reportSent: event.reportSent,
        canRecordDecision: Boolean(event.letter_printed_at && event.status === "AWAITING_VC_DOCUMENT"),
      };
    });

    // Avoid displaying the same event twice after Dean approval.
    const approvedProposalIds = new Set(
      officialEventItems.map((event) => event.proposalId)
    );

    const uniqueProposals = proposalItems.filter(
      (proposal) =>
        !(
          proposal.status === "APPROVED_BY_DEAN" &&
          approvedProposalIds.has(proposal.proposalId)
        )
    );

    return [...officialEventItems, ...uniqueProposals].sort((a, b) => {
      const aDate = Date.parse(requestedAt.get(a.proposalId) ?? a.startDate);
      const bDate = Date.parse(requestedAt.get(b.proposalId) ?? b.startDate);
      return bDate - aDate || a.id.localeCompare(b.id);
    });
  }, [proposals, events]);
  const [filter, setFilter] = useState<EventFilter>("all");
  const today = campusDay.format(new Date());
  const groups = {
    all: dashboardEvents,
    pending: dashboardEvents.filter((item) => ["SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUESTED"].includes(item.status)),
    approved: dashboardEvents.filter((item) => ["APPROVED_BY_DEAN", "AWAITING_VC_DOCUMENT", "OFFICIALLY_APPROVED"].includes(item.status)),
    rejected: dashboardEvents.filter((item) => ["REJECTED", "REJECTED_BY_VC"].includes(item.status)),
    past: dashboardEvents.filter((item) => item.endDate < today),
    ongoing: dashboardEvents.filter((item) => item.status === "OFFICIALLY_APPROVED" && item.startDate <= today && item.endDate >= today),
  };
  const pendingCount = groups.pending.length;
  const shown = groups[filter];
  const hasMoreEvents = shown.length > visibleCount;
  function select(next: typeof filter) {
    setFilter((current) => current === next ? "all" : next);
    setVisibleCount(dashboardEventBatchSize);
  }

  const name = profile.fullName.trim() || "Faculty";
  const firstLogin = dashboardEvents.length === 0;
  const needsAction = dashboardEvents.find((event) => event.status === "CHANGES_REQUESTED" || event.canRecordDecision);

  return (
    <div className="@container mx-auto max-w-7xl space-y-5 pb-3 sm:space-y-6">
      <DashboardIntro
        title="Faculty dashboard"
        description={firstLogin ? `Welcome, ${name}. Start here when you have an event to plan.` : `Welcome back, ${name}. Track your requests and manage your event teams here.`}
        actions={<Link href="/faculty/request" className={dashboardHeroLink}><Plus size={18} aria-hidden="true" />New event request</Link>}
        summary={needsAction ? <>
          <p className="text-xs font-semibold text-blue-100">Needs your attention</p>
          <p className="mt-1.5 break-words text-base font-bold">{needsAction.title}</p>
          <Link href={`/faculty/events/${needsAction.proposalId}/${needsAction.status === "CHANGES_REQUESTED" ? "edit" : "decision"}`} className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-white hover:underline">
            {needsAction.status === "CHANGES_REQUESTED" ? "Review feedback" : "Record VC decision"} <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </> : <>
          <p className="text-xs font-semibold text-blue-100">{firstLogin ? "What to prepare" : "Pending approval"}</p>
          <p className="mt-1.5 text-base font-bold">{firstLogin ? "Event details, schedule, and budget" : pendingCount ? `${pendingCount} ${pendingCount === 1 ? "request" : "requests"} with the Dean` : "No requests waiting for review"}</p>
          <p className="mt-1 text-sm text-blue-100">{firstLogin ? "Save a draft if you need more time." : "Decisions appear in your notifications."}</p>
        </>}
      />

      <section aria-label="Event statistics" className="grid auto-rows-fr grid-cols-3 gap-2 sm:gap-4">
        <StatCard title="Pending approval" count={pendingCount} selected={filter === "pending"} onSelect={() => select("pending")} icon={Clock} />
        <StatCard title="Approved events" count={groups.approved.length} selected={filter === "approved"} onSelect={() => select("approved")} icon={CalendarCheck} />
        <StatCard title="Ongoing events" count={groups.ongoing.length} selected={filter === "ongoing"} onSelect={() => select("ongoing")} icon={Calendar} />
      </section>

      <div className="grid min-w-0 items-start gap-5 @min-[54rem]:grid-cols-[minmax(0,1.9fr)_minmax(16rem,1fr)]">
        <section aria-labelledby="dashboard-events-heading" className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="dashboard-events-heading" className="text-xl font-bold tracking-tight text-brand-primary">{filter === "ongoing" ? "Ongoing events" : "My events"}</h2>
            {!firstLogin && <Link href="/faculty/events" className={dashboardTextLink}>View all {dashboardEvents.length}<ChevronRight size={17} aria-hidden="true" /></Link>}
          </div>
          {!firstLogin && <div role="group" aria-label="Filter my events" className="flex flex-wrap gap-2 pb-1">
            {trackingFilters.map((key) => (
              <button key={key} type="button" aria-pressed={filter === key}
                onClick={() => { if (filter !== key) select(key); }}
                className="min-h-9 rounded-full bg-[#ebeff7] px-3.5 py-2 text-xs font-semibold text-text-secondary hover:bg-brand-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary aria-pressed:bg-brand-primary aria-pressed:text-white aria-pressed:hover:bg-brand-hover">
                {filterLabels[key]}
              </button>
            ))}
            <span className="sr-only" role="status">{filterLabels[filter]}, {shown.length} events</span>
          </div>}
          {firstLogin ? <div className={`${dashboardPanel} overflow-hidden`}>
            <DashboardEmpty icon={Calendar} title="No events yet" action={
              <Link href="/faculty/request" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-hover"><Plus size={16} aria-hidden="true" />Propose your first event</Link>
            }>
              Send a request to the Dean, then follow its progress and feedback here.
            </DashboardEmpty>
          </div> : !shown.length ? <div className={dashboardPanel}>
            <DashboardEmpty icon={Calendar} title="No matching events">Select another status or show all events.</DashboardEmpty>
          </div> : shown.slice(0, visibleCount).map((event) => <EventCard key={event.id} event={event} today={today} />)}
          {hasMoreEvents && <div className="flex justify-center">
            <button type="button" onClick={() => setVisibleCount((count) => count + dashboardEventBatchSize)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-brand-border bg-white px-4 text-sm font-semibold text-brand-primary hover:bg-brand-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary">
              Load more events <ChevronDown size={16} aria-hidden="true" />
            </button>
          </div>}
        </section>

        <aside aria-label="Faculty shortcuts and updates" className="min-w-0 space-y-4">
          <section className={`${dashboardPanel} overflow-hidden`} aria-labelledby="faculty-shortcuts">
            <h2 id="faculty-shortcuts" className="border-b border-brand-border px-4 py-3.5 text-base font-bold text-brand-primary sm:px-5">Quick links</h2>
            <ul className="divide-y divide-brand-border">
              {(firstLogin ? [
                { href: "/faculty/profile", label: "Set up your profile", detail: "Update your details and e-signature", icon: UserRound },
                { href: "/faculty/events", label: "My Events", detail: "Find and track your requests", icon: ClipboardList },
              ] : [
                { href: "/faculty/committees", label: "Committees", detail: "Organize teams for approved events", icon: UsersRound },
                { href: "/faculty/reports", label: "Reports", detail: "Find committee files and submissions", icon: Archive },
              ]).map(({ href, label, detail, icon: Icon }) => <li key={href}>
                <Link href={href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-brand-canvas focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-brand-primary sm:px-5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-selected text-brand-primary"><Icon size={17} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-brand-primary">{label}</span><span className="mt-0.5 block text-xs text-text-secondary">{detail}</span></span>
                  <ChevronRight size={16} className="shrink-0 text-brand-primary" aria-hidden="true" />
                </Link>
              </li>)}
            </ul>
          </section>
          <FacultyNotificationPreview className={dashboardCard} />
        </aside>
      </div>
    </div>
  );
}
