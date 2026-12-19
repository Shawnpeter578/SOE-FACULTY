import Link from "next/link";
import Form from "next/form";
import { ArrowLeft, CheckCircle2, CircleDot, Clock3, ImageIcon, Inbox, Search } from "lucide-react";
import { AfterFive } from "@/components/after-five";
import LogoutButton from "@/components/logout-button";
import { SupportThread, TicketBadge } from "@/components/support-thread";
import { formatApprovalTime as ticketTime } from "@/lib/event-approval";
import { createClient } from "@/lib/supabase/server";
import { AdminLogin, RefreshInbox, TicketStatus } from "./controls";

const filters = [
  { name: "All", icon: Inbox, tone: "bg-brand-selected text-brand-primary" },
  { name: "Open", icon: CircleDot, tone: "bg-amber-50 text-amber-700" },
  { name: "In progress", icon: Clock3, tone: "bg-blue-50 text-blue-700" },
  { name: "Resolved", icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
];
const pageSize = 15;
const panel = "min-w-0 rounded-2xl border border-brand-border bg-white shadow-card";
const fields = "id,subject,description,category,status,created_at,last_activity_at,unread_reply_id,reporter_name,reporter_email,reporter_role,page_path,support_screenshots(position)";

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) return <AdminLogin />;
  const { data: account } = await db.from("profiles").select("role,full_name").eq("id", id).maybeSingle();
  if (account?.role !== "ADMIN") return <AdminLogin />;

  const params = await searchParams;
  const status = filters.find(item => item.name === params.status)?.name ?? "All";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const page = Math.min(100000, Math.max(1, Number.parseInt(String(params.page), 10) || 1));
  const start = (page - 1) * pageSize;
  function url(filter = status, number = 1, ticket?: string) {
    const query = new URLSearchParams({ status: filter });
    if (q) query.set("q", q);
    if (number > 1) query.set("page", String(number));
    if (ticket) query.set("ticket", ticket);
    return "/admin?" + query;
  }
  let query = db.from("support_tickets").select(fields, { count: "exact" })
    .order("last_activity_at", { ascending: false }).order("id", { ascending: false });
  if (status !== "All") query = query.eq("status", status);
  if (q) {
    const term = q.replace(/[^\p{L}\p{N} @.+-]/gu, "").trim();
    if (/^[a-f\d]{8}$/i.test(term)) {
      query = query.gte("id", term + "-0000-0000-0000-000000000000").lte("id", term + "-ffff-ffff-ffff-ffffffffffff");
    } else if (term) {
      query = query.or(["subject", "reporter_name", "reporter_email", "category"].map(column => `${column}.ilike.%${term}%`).join(","));
    } else query = query.eq("subject", q);
  }
  const [{ data: reports, count, error }, counts] = await Promise.all([
    query.range(start, start + pageSize - 1),
    Promise.all(filters.map(({ name }) => {
      const total = db.from("support_tickets").select("id", { count: "exact", head: true });
      return name === "All" ? total : total.eq("status", name);
    })),
  ]);
  const ticket = reports?.find(item => item.id === params.ticket) ?? reports?.[0];
  const viewing = Boolean(params.ticket && ticket?.id === params.ticket);

  return <main className="min-h-dvh bg-brand-canvas text-brand-primary">
    <header className="border-b border-brand-border bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 sm:px-8">
        <AfterFive />
        <span className="hidden border-l border-brand-border pl-4 text-sm text-text-secondary sm:block">Admin workspace</span>
        <span className="ml-auto truncate text-sm font-semibold">{account.full_name}</span>
        <LogoutButton />
      </div>
    </header>
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#111e42]">Support inbox</h1>
          <p className="mt-1.5 text-sm text-text-secondary">Review complaints and reply to faculty and deans.</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Form action="/admin" role="search" className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-brand-border bg-white px-3 focus-within:border-brand-primary">
            <input type="hidden" name="status" value={status} />
            <input type="search" key={q} name="q" defaultValue={q} maxLength={100} placeholder="Subject, person or reference" aria-label="Search reports" className="min-w-0 flex-1 py-3 text-sm outline-none sm:w-60" />
            <button aria-label="Search" className="p-1"><Search size={17} /></button>
          </Form>
          <RefreshInbox />
        </div>
      </div>
      <nav aria-label="Filter reports" className="my-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {filters.map(({ name, icon: Icon, tone }, index) => (
          <Link key={name} href={url(name)} aria-current={status === name ? "page" : undefined}
            className={`${panel} flex items-center gap-3 p-3 transition-colors hover:border-brand-primary/40 aria-[current=page]:border-brand-primary aria-[current=page]:ring-1 aria-[current=page]:ring-brand-primary sm:p-4`}>
            <span className={`grid size-9 shrink-0 place-items-center rounded-xl sm:size-11 ${tone}`}><Icon size={19} /></span>
            <span><span className="block text-xl font-bold tabular-nums">{counts[index].count ?? "–"}</span>
              <span className="text-xs font-medium text-text-secondary sm:text-sm">{name === "All" ? "All reports" : name}</span></span>
          </Link>
        ))}
      </nav>
      {q && <p className="mb-4 text-sm text-text-secondary">Results for “{q}” · <Link className="font-semibold text-brand-primary" href="/admin">Clear search</Link></p>}
      {error ? <p role="alert" className={`${panel} p-6 text-red-700`}>Couldn’t load reports. Refresh to try again.</p>
        : !ticket || !reports ? <section className={`${panel} px-5 py-16 text-center`}>
          <Inbox className="mx-auto mb-4 text-text-secondary" size={32} />
          <h2 className="text-lg font-bold">{q || status !== "All" || page > 1 ? "No matching reports" : "Your inbox is clear"}</h2>
          {q || status !== "All" || page > 1 ? <Link className="mt-3 inline-block text-sm font-semibold" href="/admin">View all reports</Link>
            : <p className="mt-2 text-sm text-text-secondary">New reports from the help center will appear here.</p>}
        </section> : <div className="grid items-start gap-5 lg:grid-cols-[minmax(20rem,2fr)_minmax(0,3fr)]">
          <section className={`${panel} overflow-hidden ${viewing ? "hidden lg:block" : ""}`} aria-label="Reports">
            <h2 className="flex items-center justify-between border-b border-brand-border px-5 py-4 font-bold">
              {status === "All" ? "All reports" : status}<span className="text-xs font-normal text-text-secondary">Latest activity first</span>
            </h2>
            <div className="max-h-[65dvh] divide-y divide-brand-border overflow-y-auto">
              {reports.map(item => <Link key={item.id} href={url(status, page, item.id)} scroll={false}
                aria-current={ticket.id === item.id ? "page" : undefined}
                className="block border-l-[3px] border-transparent p-4 hover:bg-brand-canvas lg:aria-[current=page]:border-brand-primary lg:aria-[current=page]:bg-[#eef2fb]">
                <div className="flex items-center justify-between gap-2 text-xs text-text-secondary">
                  <span>{item.category} · #{item.id.slice(0, 8).toUpperCase()}</span><TicketBadge status={item.status} />
                </div>
                <h3 className="mt-1 truncate font-bold">{item.subject}</h3>
                <div className="mt-2 flex flex-wrap justify-between gap-1 text-xs text-text-secondary">
                  <span className="truncate">{item.reporter_name}</span><span>{ticketTime(item.last_activity_at)}</span>
                </div>
              </Link>)}
            </div>
            <div className="flex items-center justify-between border-t border-brand-border px-5 py-3 text-xs font-semibold">
              {page > 1 && <Link href={url(status, page - 1)}>Previous</Link>}
              <span className="text-text-secondary">{start + 1}–{start + reports.length} of {count}</span>
              {count && start + pageSize < count ? <Link href={url(status, page + 1)}>Next</Link> : null}
            </div>
          </section>
          <section className={`${panel} p-5 sm:p-6 ${viewing ? "" : "hidden lg:block"}`} key={ticket.id}>
            <Link href={url(status, page)} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold lg:hidden"><ArrowLeft size={16} />All reports</Link>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-text-secondary">{ticket.category} · #{ticket.id.slice(0, 8).toUpperCase()}</span>
              <TicketBadge status={ticket.status} />
            </div>
            <h2 className="mt-2 text-xl font-bold tracking-tight [overflow-wrap:anywhere]">{ticket.subject}</h2>
            <p className="mt-2 text-sm text-text-secondary [overflow-wrap:anywhere]">{ticket.reporter_name} · {ticket.reporter_role === "DEAN" ? "Dean" : "Faculty"} · {ticket.reporter_email}</p>
            <p className="mt-1 text-xs text-text-secondary [overflow-wrap:anywhere]">Reported from {ticket.page_path}</p>
            <SupportThread ticket={ticket} reporter={ticket.reporter_name}>
              {ticket.support_screenshots.length > 0 && <div className="mt-3 flex flex-wrap gap-2">
                {ticket.support_screenshots.map(({ position }: { position: number }) => (
                  <a key={position} href={`/admin/screenshots/${ticket.id}/${position}`} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-brand-border bg-white px-3 py-2 text-xs font-semibold hover:bg-brand-selected">
                    <ImageIcon size={15} /> Screenshot {position}
                  </a>
                ))}
              </div>}
            </SupportThread>
            <TicketStatus key={ticket.status} id={ticket.id} status={ticket.status} />
          </section>
        </div>}
    </div>
  </main>;
}
