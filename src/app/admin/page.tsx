import { AfterFive } from "@/components/after-five";
import Link from "next/link";
import { ChevronDown, ImageIcon } from "lucide-react";
import LogoutButton from "@/components/logout-button";
import { createClient } from "@/lib/supabase/server";
import { AdminLogin, TicketStatus } from "./controls";

const filters = ["All", "Open", "In progress", "Resolved"];
const pageSize = 25;

function inboxUrl(status: string, page = 1) {
  return "/admin?" + new URLSearchParams({ status, page: String(page) });
}

export default async function AdminPage({ searchParams }: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) return <AdminLogin />;
  const { data: account } = await supabase.from("profiles").select("role,full_name").eq("id", id).maybeSingle();
  if (account?.role !== "ADMIN") return <AdminLogin />;

  const params = await searchParams;
  const status = filters.find((value) => value === params.status) ?? "All";
  const page = Math.max(1, Math.min(100000, Number.parseInt(params.page ?? "", 10) || 1));
  const start = (page - 1) * pageSize;
  let query = supabase.from("support_tickets")
    .select("id,subject,description,category,status,created_at,reporter_name,reporter_email,reporter_role,page_path,support_screenshots(position)", { count: "exact" })
    .order("created_at", { ascending: false }).order("id", { ascending: false });
  if (status !== "All") query = query.eq("status", status);
  const { data: reports, error, count } = await query.range(start, start + pageSize - 1);

  return <main className="min-h-dvh bg-brand-canvas text-brand-primary">
    <header className="border-b border-brand-border bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-4">
        <AfterFive />
        <span className="ml-auto truncate text-sm">{account.full_name}</span>
        <LogoutButton />
      </div>
    </header>
    <section className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="text-3xl font-bold tracking-tight">Support inbox</h1>
      <nav aria-label="Filter reports" className="my-6 flex flex-wrap items-center gap-2 text-sm">
        {filters.map((filter) => <Link key={filter} href={inboxUrl(filter)} aria-current={filter === status ? "page" : undefined}
          className={"rounded-xl px-4 py-2.5 font-semibold " + (filter === status ? "bg-brand-primary text-white" : "bg-white hover:bg-brand-selected")}>{filter}</Link>)}
        {count !== null && <span className="ml-auto text-text-secondary">{count} {count === 1 ? "report" : "reports"}</span>}
      </nav>
      <div className="divide-y divide-brand-border overflow-hidden rounded-2xl border border-brand-border bg-white">
        {error ? <p role="alert" className="p-6 text-red-700">Couldn’t load reports. Refresh to try again.</p>
          : !reports.length ? <p className="p-12 text-center text-text-secondary">{status === "All" ? "No reports yet." : "No reports with this status."}</p>
          : reports.map((ticket) => <details key={ticket.id} className="group [overflow-wrap:anywhere]">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-5 hover:bg-brand-canvas">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-text-secondary">{ticket.category} · #{ticket.id.slice(0, 8).toUpperCase()} · {new Date(ticket.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })} IST</p>
                <h2 className="my-1 font-bold">{ticket.subject}</h2>
                <p className="text-sm text-text-secondary">{ticket.reporter_name} · {ticket.reporter_role === "DEAN" ? "Dean" : "Faculty"}</p>
              </div>
              <span className={"rounded-lg px-3 py-1 text-xs font-semibold " + (ticket.status === "Resolved" ? "bg-emerald-50 text-emerald-800" : "bg-brand-selected")}>{ticket.status}</span>
              <ChevronDown size={16} className="group-open:rotate-180" />
            </summary>
            <div className="px-5 pb-5 text-sm">
              <p className="whitespace-pre-wrap rounded-xl bg-brand-canvas p-4 leading-relaxed">{ticket.description}</p>
              {ticket.support_screenshots.length > 0 && <div className="mt-3 flex flex-wrap gap-2">
                {ticket.support_screenshots.map(({ position }: { position: number }) => (
                  <a key={position} href={`/admin/screenshots/${ticket.id}/${position}`} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-brand-border px-3 py-2 font-semibold hover:bg-brand-selected">
                    <ImageIcon size={16} /> View screenshot {position}
                  </a>
                ))}
              </div>}
              <p className="mt-4">{ticket.reporter_email}</p>
              <p className="mt-1 text-text-secondary">Reported from {ticket.page_path}</p>
              <TicketStatus key={ticket.status} id={ticket.id} status={ticket.status} />
            </div>
          </details>)}
      </div>
      <div className="mt-5 flex text-sm font-semibold">
        {page > 1 && <Link href={inboxUrl(status, page - 1)}>Previous page</Link>}
        {count && start + pageSize < count ? <Link className="ml-auto" href={inboxUrl(status, page + 1)}>Next page</Link> : null}
      </div>
    </section>
  </main>;
}
