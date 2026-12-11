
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

const dashboardEventBatchSize = 5;

type StageStatus = "completed" | "current" | "upcoming";

interface Stage {
  label: string;
  status: StageStatus;
}

interface DashboardProposal {
  id: string;
  title: string;
  venue: string;
  start_date: string;
  end_date: string;
  status: string;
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
  title: string;
  dateStr: string;
  location: string;
  status: string;
  stages: Stage[];
  canRecordDecision?: boolean;
}

const dashboardCard = `${dashboardPanel} p-4 sm:p-5`;


function PipelineBar({ stages }: { stages: Stage[] }) {
  const colors: Record<StageStatus, string> = {
    completed: "bg-emerald-600",
    current: "bg-brand-primary",
    upcoming: "bg-brand-border",
  };

  return (
    <div className="mt-4 rounded-2xl bg-brand-canvas px-3 py-3 sm:px-4">
      <p className="mb-2.5 text-xs font-semibold text-brand-primary">Event progress</p>
      <ol aria-label="Event progress" className="grid grid-cols-5 gap-x-1.5 sm:gap-x-2.5">
        {stages.map((stage) => (
          <li key={stage.label} aria-current={stage.status === "current" ? "step" : undefined} className="min-w-0">
            <span aria-hidden="true" className={`mb-1.5 block h-1.5 rounded-full ${colors[stage.status]}`} />
            <span className={`block text-[10px] leading-tight [overflow-wrap:anywhere] sm:text-xs ${stage.status === "current" ? "font-bold text-brand-primary" : "font-medium text-text-secondary"}`}>
              {stage.label}<span className="sr-only">, {stage.status}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function EventCard({ event }: { event: EventItem }) {
  const declined = event.status === "REJECTED" || event.status === "REJECTED_BY_VC";
  const approved = event.status === "APPROVED_BY_DEAN" || event.status === "OFFICIALLY_APPROVED";
  const StatusIcon = declined ? X : approved ? Check : Clock;
  const detailHref = `/faculty/events/${event.proposalId}`;

  return (
    <article className={`${dashboardCard} transition-colors hover:bg-brand-selected`}>
      <Link
        href={detailHref}
        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-xl no-underline hover:no-underline focus:no-underline active:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary sm:gap-4"
      >
        <div className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-brand-selected py-2.5 text-brand-primary sm:w-14" aria-hidden="true">
          <span className="text-[10px] font-bold uppercase tracking-wider sm:text-xs">{event.month}</span>
          <span className="mt-0.5 text-xl font-bold leading-none tabular-nums sm:text-2xl">{event.day}</span>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
            <h3 className="min-w-0 text-base font-bold leading-snug tracking-tight text-text-primary [overflow-wrap:anywhere] sm:text-lg">
              {event.title}
            </h3>
            <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(event.status)}`}>
              <StatusIcon size={14} className="shrink-0" aria-hidden="true" />
              <span>{getStatusLabel(event.status)}</span>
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

        <span className="flex size-7 items-center justify-center rounded-full bg-brand-canvas text-brand-primary sm:size-9">
          <ChevronRight size={17} aria-hidden="true" />
        </span>
      </Link>

      {!declined && <PipelineBar stages={event.stages} />}

      {event.canRecordDecision && (
        <Link href={`${detailHref}/decision`} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-primary px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-hover">
          Record VC decision <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}

      {event.status === "CHANGES_REQUESTED" && (
        <Link
          href={`${detailHref}/edit`}
          className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full bg-warning-bg px-3.5 py-2 text-sm font-semibold text-amber-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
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

function getProposalStages(status: string): Stage[] {
  const deanCompleted = status === "APPROVED_BY_DEAN";

  return [
    {
      label: "Dean",
      status: deanCompleted ? "completed" : "current",
    },
    { label: "VC document", status: "upcoming" },
    { label: "Committees", status: "upcoming" },
    { label: "Event", status: "upcoming" },
    { label: "Reports", status: "upcoming" },
  ];
}

function getEventStages(status: string): Stage[] {
  const documentUploaded = status === "OFFICIALLY_APPROVED";

  return [
    { label: "Dean", status: "completed" },
    {
      label: "VC document",
      status: documentUploaded ? "completed" : "current",
    },
    { label: "Committees", status: "upcoming" },
    { label: "Event", status: "upcoming" },
    { label: "Reports", status: "upcoming" },
  ];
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
        title: proposal.title,
        dateStr: formatEventDateRange(
          proposal.start_date,
          proposal.end_date
        ),
        location: proposal.venue,
        status: proposal.status,
        stages: getProposalStages(proposal.status),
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
        title: event.title,
        dateStr: formatEventDateRange(
          event.start_date,
          event.end_date
        ),
        location: event.venue,
        status: event.status,
        stages: getEventStages(event.status),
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
  const hasMoreEvents = dashboardEvents.length > visibleCount;

  const pendingCount = proposals.filter((proposal) =>
    ["SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUESTED"].includes(
      proposal.status
    )
  ).length;

  const approvedCount = events.filter((event) => event.status !== "REJECTED_BY_VC").length;

  const today = campusDay.format(new Date());
  const ongoingCount = events.filter((event) => {
    return (
      event.status === "OFFICIALLY_APPROVED" &&
      event.start_date <= today &&
      event.end_date >= today
    );
  }).length;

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
        <StatCard title="Pending approval" count={pendingCount} icon={Clock} />
        <StatCard title="Approved events" count={approvedCount} icon={CalendarCheck} />
        <StatCard title="Ongoing events" count={ongoingCount} icon={Calendar} />
      </section>

      <div className="grid min-w-0 items-start gap-5 @min-[54rem]:grid-cols-[minmax(0,1.9fr)_minmax(16rem,1fr)]">
        <section aria-labelledby="dashboard-events-heading" className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="dashboard-events-heading" className="text-xl font-bold tracking-tight text-brand-primary">My events</h2>
              {!firstLogin && <p className="mt-0.5 text-sm text-text-secondary">Your latest requests and approval progress.</p>}
            </div>
            {!firstLogin && <Link href="/faculty/events" className={dashboardTextLink}>View all {dashboardEvents.length}<ChevronRight size={17} aria-hidden="true" /></Link>}
          </div>
          {firstLogin ? <div className={`${dashboardPanel} overflow-hidden`}>
            <DashboardEmpty icon={Calendar} title="No events yet" action={
              <Link href="/faculty/request" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-hover"><Plus size={16} aria-hidden="true" />Propose your first event</Link>
            }>
              Send a request to the Dean, then follow its progress and feedback here.
            </DashboardEmpty>
          </div> : dashboardEvents.slice(0, visibleCount).map((event) => <EventCard key={event.id} event={event} />)}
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
