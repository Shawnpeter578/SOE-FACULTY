"use client";

import Link from "next/link";
import MetricCard from "@/components/metric-card";
import ReportProblem from "@/components/report-problem";
import { DashboardEmpty, DashboardIntro, dashboardHeroLink, dashboardPanel, dashboardTextLink } from "@/components/dashboard-overview";
import { useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { DeanActivity } from "../workspace";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Archive,
  Inbox,
  UserRound,
  CircleX,
  Clock3,
  FileCheck2,
  FileText,
  X,
} from "lucide-react";

export type DashboardItem = {
  id: string;
  title: string;
  venue: string;
  startDate: string;
  status: string;
  kind: "proposal" | "event";
  href: string;
  person: string;
  updatedAt: string;
  reviewNote: string | null;
};

type DashboardTab = "new" | "review" | "vc" | "approved" | "closed";

function notificationKey(request: DashboardItem) {
  return `${request.id}:${request.updatedAt}`;
}

function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function readSeenRequests(stored: string) {
  try {
    const keys: unknown = JSON.parse(stored);
    return Array.isArray(keys) ? keys.filter((key): key is string => typeof key === "string") : [];
  } catch {
    return [];
  }
}

function NewRequestAlert({ deanId, requests }: { deanId: string; requests: DashboardItem[] }) {
  const storageKey = `eventdesk:seen-requests:${deanId}`;
  const [acknowledged, setAcknowledged] = useState<string[]>([]);
  const stored = useSyncExternalStore(
    subscribeToStorage,
    () => {
      try {
        return sessionStorage.getItem(storageKey) ?? "[]";
      } catch {
        return "[]";
      }
    },
    () => null,
  );
  const seen = new Set([...readSeenRequests(stored ?? "[]"), ...acknowledged]);
  const unseen = stored === null ? [] : requests.filter((request) => !seen.has(notificationKey(request)));
  const latest = unseen[0];

  function acknowledge(requestsToDismiss: DashboardItem[]) {
    const updated = [...seen, ...requestsToDismiss.map(notificationKey)];
    setAcknowledged(updated);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {
      // Dismissal still applies while this dashboard is open.
    }
  }

  if (!latest) return null;

  return (
    <aside aria-label="New request notification" className="fixed inset-x-4 top-4 z-50 max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-lg sm:left-auto sm:right-6 sm:top-6 sm:w-full">
      <div className="flex items-start gap-3">
        <span className="rounded-full bg-slate-50 p-2 text-[#1E2B58]"><Bell size={18} aria-hidden="true" /></span>
        <div role="status" className="min-w-0 flex-1">
          <p className="text-sm font-bold">{unseen.length === 1 ? "New event request" : `${unseen.length} new event requests`}</p>
          <p className="mt-1 break-words text-sm">{latest.title}</p>
          <p className="mt-1 text-xs text-slate-500">Submitted by {latest.person}</p>
        </div>
        <button type="button" onClick={() => acknowledge(unseen)} aria-label="Dismiss new request notification" className="rounded-md p-1 text-[#1E2B58] hover:bg-slate-100">
          <X size={18} />
        </button>
      </div>
      <Link href={latest.href} onClick={() => acknowledge([latest])} className="ml-12 mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#1E2B58] hover:underline">
        {unseen.length === 1 ? "Review request" : "Review latest request"} <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </aside>
  );
}

const tabLabels: Record<DashboardTab, string> = {
  new: "New requests",
  review: "Under review",
  vc: "Awaiting VC",
  approved: "Approved",
  closed: "Closed",
};

const emptyTitles: Record<DashboardTab, string> = {
  new: "No new requests",
  review: "No requests under review",
  vc: "No events awaiting VC approval",
  approved: "No approved events",
  closed: "No closed events",
};

const icons = {
  new: FileText,
  review: FileCheck2,
  vc: Clock3,
  approved: CheckCircle2,
  closed: CircleX,
};

const statusColors: Record<string, string> = {
  SUBMITTED: "bg-blue-50 text-blue-700",
  UNDER_REVIEW: "bg-yellow-50 text-yellow-800",
  AWAITING_VC_DOCUMENT: "bg-yellow-50 text-yellow-800",
  REJECTED: "bg-red-50 text-red-700",
  REJECTED_BY_VC: "bg-red-50 text-red-700",
};

const requestsPerPage = 5;
const actionClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1E2B58] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#162044] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E2B58]";

function formatDate(value: string, options?: Intl.DateTimeFormatOptions) {
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...options,
  }).format(date);
}

function formatRelative(value: string) {
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  if (!Number.isFinite(elapsed)) return "Recently";
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export default function DeanDashboard({
  deanId,
  deanName,
  proposals,
  events,
  activities,
}: {
  deanId: string;
  deanName: string;
  proposals: DashboardItem[];
  events: DashboardItem[];
  activities: DeanActivity[];
}) {
  const [selectedTab, setSelectedTab] = useState<DashboardTab | null>(null);
  const [page, setPage] = useState(0);
  const router = useRouter();
  const panel = useSearchParams().get("panel");
  const showHelp = panel === "help";

  function closePanel() {
    router.replace("/dean/dashboard", { scroll: false });
  }

  const groups: Record<DashboardTab, DashboardItem[]> = {
    new: proposals.filter((item) => item.status === "SUBMITTED"),
    review: proposals.filter((item) => ["UNDER_REVIEW", "CHANGES_REQUESTED"].includes(item.status)),
    vc: events.filter((item) => item.status === "AWAITING_VC_DOCUMENT"),
    approved: events.filter((item) => item.status === "OFFICIALLY_APPROVED"),
    closed: [...proposals.filter((item) => item.status === "REJECTED"), ...events.filter((item) => item.status === "REJECTED_BY_VC")],
  };

  const tabs = Object.keys(tabLabels) as DashboardTab[];
  const activeTab = selectedTab ?? tabs.find((tab) => groups[tab].length > 0) ?? "new";
  const firstLogin = proposals.length === 0 && events.length === 0;
  const filteredItems = groups[activeTab];
  const lastPage = Math.max(0, Math.ceil(filteredItems.length / requestsPerPage) - 1);
  const currentPage = Math.min(page, lastPage);
  const firstIndex = currentPage * requestsPerPage;
  const visibleItems = filteredItems.slice(firstIndex, firstIndex + requestsPerPage);
  const needsDecision = groups.new[0] ?? groups.review.find((item) => item.status === "UNDER_REVIEW");
  const awaitingReview = groups.new.length + groups.review.filter((item) => item.status === "UNDER_REVIEW").length;

  function selectTab(tab: DashboardTab) {
    setSelectedTab(tab);
    setPage(0);
  }

  return (
    <>
      <NewRequestAlert key={deanId} deanId={deanId} requests={groups.new} />
      <div className="@container mx-auto w-full min-w-0 max-w-7xl space-y-5 pt-4 sm:space-y-6 lg:pt-8">
        <DashboardIntro
          title="Dean dashboard"
          description={firstLogin ? `Welcome, ${deanName}. This is where faculty event requests will arrive for your review.` : `Welcome back, ${deanName}. Review faculty requests and follow decisions through to VC approval.`}
          actions={<Link href="/dean/proposals" className={dashboardHeroLink}><Inbox size={18} aria-hidden="true" />Open requests <ArrowRight size={16} aria-hidden="true" /></Link>}
          summary={needsDecision ? <>
            <p className="text-xs font-semibold text-blue-100">{awaitingReview} {awaitingReview === 1 ? "request" : "requests"} awaiting your review</p>
            <p className="mt-1.5 break-words text-base font-bold">{needsDecision.title}</p>
            <Link href={needsDecision.href} className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-white hover:underline">Open request <ArrowRight size={15} aria-hidden="true" /></Link>
          </> : <>
            <p className="text-xs font-semibold text-blue-100">Review queue</p>
            <p className="mt-1.5 text-base font-bold">{firstLogin ? "Ready for your first request" : "All caught up"}</p>
            <p className="mt-1 text-sm text-blue-100">New requests will appear here when faculty submit them.</p>
          </>}
        />

        <section aria-label="Filter event requests by status" className="grid auto-rows-fr grid-cols-3 gap-2 sm:gap-3 @min-[43rem]:grid-cols-5">
          {tabs.map((tab) => <MetricCard key={tab} title={tabLabels[tab]} count={groups[tab].length} icon={icons[tab]}
            onSelect={() => selectTab(tab)} selected={activeTab === tab} />)}
        </section>

        <div className="grid min-w-0 items-start gap-5 @min-[59rem]:grid-cols-[minmax(0,2.1fr)_minmax(16rem,1fr)]">
          <section id="events" aria-labelledby="dean-queue-heading" className={`${dashboardPanel} @container scroll-mt-24 overflow-hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
              <div>
                <h2 id="dean-queue-heading" className="text-xl font-bold tracking-tight text-brand-primary">Request queue</h2>
                <p className="mt-0.5 text-sm text-text-secondary">{tabLabels[activeTab]}</p>
              </div>
              <Link href="/dean/proposals" className={dashboardTextLink}>All requests <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>

            {visibleItems.length ? (
              <>
                <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(7rem,0.8fr)_minmax(7rem,1fr)_auto] gap-4 border-y border-slate-100 bg-slate-50 px-7 py-3 text-sm font-medium text-slate-600 @min-[40rem]:grid">
                  <span>Event</span><span>Event date</span><span>Status</span><span className="min-w-24 text-right">Action</span>
                </div>
                <ul className="divide-y divide-slate-100 border-y border-slate-100 @min-[40rem]:border-y-0">
                  {visibleItems.map((item) => (
                    <li key={item.id} className="grid grid-cols-1 @min-[40rem]:grid-cols-[minmax(0,1.6fr)_minmax(7rem,0.8fr)_minmax(7rem,1fr)_auto] items-center gap-3 px-5 py-4 transition-colors hover:bg-brand-selected sm:px-7 @min-[40rem]:gap-4">
                      <div className="min-w-0">
                        <Link href={item.href} className="block break-words rounded-sm text-base font-semibold text-slate-900 no-underline hover:no-underline focus:no-underline active:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary">
                          {item.title}
                        </Link>
                        <p className="mt-1 break-words text-sm text-slate-600">{item.person}{item.venue ? ` · ${item.venue}` : ""}</p>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <CalendarDays size={16} className="shrink-0 text-slate-500" aria-hidden="true" />{formatDate(item.startDate)}
                      </div>
                      <div><StatusPill status={item.status} /></div>
                      <div className="flex flex-wrap items-center gap-2 @min-[40rem]:justify-end">
                        <Link href={item.href} aria-label={`${item.kind === "proposal" ? "Review" : "View"} ${item.title}`} className={actionClass}>
                          {item.kind === "proposal" ? "Review" : "View"} <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="border-t border-brand-border">
                <DashboardEmpty icon={Inbox}
                  title={firstLogin && activeTab === "new" ? "No requests yet" : emptyTitles[activeTab]}
                  action={firstLogin && activeTab === "new" ? <Link href="/dean/profile" className={dashboardTextLink}><UserRound size={16} aria-hidden="true" />Set up your profile</Link> : undefined}
                >
                  {firstLogin && activeTab === "new" ? "When faculty submit an event, open the request here to review its details and make a decision." : "Select another status above to see other requests."}
                </DashboardEmpty>
              </div>
            )}

            {visibleItems.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:px-7">
                <p className="text-sm text-slate-600">Showing {firstIndex + 1}–{firstIndex + visibleItems.length} of {filteredItems.length}</p>
                {lastPage > 0 && (
                  <div className="flex gap-2">
                    <button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-[#1E2B58] enabled:hover:bg-slate-50 disabled:opacity-45">
                      <ChevronLeft size={16} aria-hidden="true" /> Previous
                    </button>
                    <button type="button" disabled={currentPage === lastPage} onClick={() => setPage(currentPage + 1)} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-[#1E2B58] enabled:hover:bg-slate-50 disabled:opacity-45">
                      Next <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          <aside aria-label="Dean shortcuts and updates" className="min-w-0 space-y-4">
            <section className={`${dashboardPanel} overflow-hidden`} aria-labelledby="dean-activity-title">
              <h2 id="dean-activity-title" className="border-b border-brand-border px-4 py-3.5 text-base font-bold text-brand-primary sm:px-5">Recent activity</h2>
              {activities.length ? (
                <ul className="divide-y divide-brand-border">
                  {activities.slice(0, 4).map((activity) => (
                    <li key={activity.id}>
                      <Link href={activity.href} className="flex gap-3 px-4 py-3 hover:bg-brand-canvas focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-brand-primary sm:px-5">
                        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-selected text-brand-primary">{activity.status === "APPROVED_BY_DEAN" ? <CheckCircle2 size={18} /> : activity.status === "REJECTED" ? <CircleX size={18} /> : <FileText size={18} />}</span>
                        <span className="min-w-0">
                          <span className="block break-words text-sm font-semibold text-brand-primary">{activity.title}</span>
                          <span className="mt-0.5 block text-xs text-text-secondary">{activityLabel(activity.status)}</span>
                          <span className="mt-1 block text-xs text-text-secondary">{formatRelative(activity.at)}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p className="px-4 py-4 text-sm leading-relaxed text-text-secondary sm:px-5">New submissions and approval updates will appear here.</p>}
            </section>
            <Link href="/dean/reports" className={`${dashboardPanel} flex items-center gap-3 p-4 hover:bg-brand-canvas focus-visible:outline-2 focus-visible:outline-brand-primary sm:p-5`}>
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-selected text-brand-primary"><Archive size={18} aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-brand-primary">Event reports</span><span className="mt-0.5 block text-xs text-text-secondary">Open reports submitted by faculty</span></span>
              <ChevronRight size={17} className="shrink-0 text-brand-primary" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </div>

      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) closePanel(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="dashboard-dialog-title" className="w-full max-w-lg rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="dashboard-dialog-title" className="text-xl font-bold tracking-tight text-slate-900">Dashboard help</h2>
                <p className="mt-1 text-sm text-slate-500">Quick guidance for your workspace.</p>
              </div>
              <button type="button" onClick={closePanel} aria-label="Close" className="rounded-lg p-1.5 text-[#1E2B58] hover:bg-slate-100"><X size={16} /></button>
            </div>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600">
              <p>Use the status cards to switch between requests, reviews, VC approvals, approved events, and closed requests.</p>
              <p>Use the top search bar to find requests by event name, venue, or faculty member.</p>
              <ReportProblem className="block rounded-xl bg-brand-primary px-4 py-3 font-semibold text-white">Report a problem or complaint</ReportProblem>
              <Link href="/dean/proposals" className="inline-flex items-center gap-1 font-semibold text-[#1E2B58] hover:underline">Open all requests <ArrowRight size={15} /></Link>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    SUBMITTED: "New request received",
    UNDER_REVIEW: "Under review",
    CHANGES_REQUESTED: "Changes requested",
    APPROVED_BY_DEAN: "Dean approval recorded",
    OFFICIALLY_APPROVED: "Event officially approved",
    AWAITING_VC_DOCUMENT: "Awaiting VC document",
    REJECTED: "Request closed",
    REJECTED_BY_VC: "VC disapproved",
  };
  return labels[status] ?? status.replaceAll("_", " ").toLocaleLowerCase();
}

function activityLabel(status: string) {
  const labels: Record<string, string> = {
    SUBMITTED: "New request received",
    UNDER_REVIEW: "Review started",
    CHANGES_REQUESTED: "Changes requested",
    APPROVED_BY_DEAN: "Dean approval recorded",
    OFFICIALLY_APPROVED: "VC-signed letter received",
    REJECTED: "Request closed",
  };
  return labels[status] ?? statusLabel(status);
}

function StatusPill({ status }: { status: string }) {
  const label = status === "SUBMITTED" ? "Pending" : statusLabel(status);
  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${statusColors[status] ?? "bg-emerald-50 text-emerald-800"}`}>
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
      <span>{label}</span>
    </span>
  );
}
