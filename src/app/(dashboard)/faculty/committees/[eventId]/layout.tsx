import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { formatEventDateRange } from "@/lib/event-approval";
import { committeeCoordinators } from "@/lib/event-committees";
import { committeeLoadError } from "@/lib/event-committees-server";
import { FacultyCommitteePanels } from "../faculty-committee-panels";
import { loadWorkspace } from "../faculty-event-workspace";
import { committeeLink } from "../workspace-ui";

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const shortDay = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const clock = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default async function EventLayout({ params, children }: LayoutProps<"/faculty/committees/[eventId]">) {
  const { eventId } = await params;
  const { profile, eventResult, event, committeeResult, committees, supabase } = await loadWorkspace(eventId);
  const previews = await Promise.all(committees.map(async (item) => {
    const { data, error } = await supabase.from("event_committee_updates")
      .select("details,file_name,submitted_by,submitted_by_name,created_at")
      .eq("committee_id", item.id).order("created_at", { ascending: false }).order("id").limit(1);
    const latest = data?.[0];
    const preview = latest ? `${latest.submitted_by === profile.id ? "You" : latest.submitted_by_name}: ${latest.details || latest.file_name || "Attachment removed"}` : error ? "Preview unavailable" : "No messages yet";
    return { id: item.id, name: item.name, assigned: committeeCoordinators(item).length > 0, preview,
      time: latest ? (day.format(new Date(latest.created_at)) === day.format(new Date()) ? clock : shortDay).format(new Date(latest.created_at)) : undefined };
  }));
  return (
    <div className="mx-auto max-w-[96rem] space-y-4 pb-3">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-primary px-4 py-3.5 text-white sm:px-5">
        <div className="min-w-0">
          <h1 className="break-words text-lg font-bold">{event.title}</h1>
          <p className="mt-0.5 break-words text-xs text-blue-100">{formatEventDateRange(event.start_date, event.end_date)}{event.venue && ` · ${event.venue}`}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success-bg px-2.5 py-1 text-xs font-semibold text-emerald-800"><Check size={14} aria-hidden="true" />VC approved</span>
          <details className="relative">
            <summary className={`${committeeLink} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>Switch event <ChevronDown size={15} aria-hidden="true" /></summary>
            <nav aria-label="Switch event" className="absolute left-0 top-full z-30 mt-2 w-64 max-w-[calc(100vw-3rem)] space-y-1 rounded-xl border border-brand-border bg-white p-2 text-sm text-brand-primary shadow-lg sm:left-auto sm:right-0">
              <Link href="/faculty/committees" className="block rounded-lg px-3 py-2 font-semibold hover:bg-brand-selected">All approved events</Link>
              <ul className="max-h-64 overflow-y-auto">{eventResult.data.map((item) => <li key={item.id}>
                <Link href={`/faculty/committees/${item.id}`} aria-current={item.id === event.id ? "true" : undefined} className={`block break-words rounded-lg px-3 py-2 hover:bg-brand-selected ${item.id === event.id ? "bg-brand-selected font-semibold" : ""}`}>{item.title}</Link>
              </li>)}</ul>
            </nav>
          </details>
          <Link href={`/faculty/events/${event.proposal_id}`} className={committeeLink}>Event details</Link>
          <Link href={`/faculty/reports?event=${event.id}`} className={committeeLink}>Event files</Link>
        </div>
      </header>

      {committeeResult.error
        ? <p role="status" className="rounded-xl border border-brand-border bg-white p-5 text-sm text-text-secondary">{committeeLoadError(committeeResult.error.code)}</p>
        : <FacultyCommitteePanels key={eventId} eventId={eventId} items={previews}>{children}</FacultyCommitteePanels>}
    </div>
  );
}
