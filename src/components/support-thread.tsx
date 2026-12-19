"use client";

import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { sendSupportReply } from "@/app/(dashboard)/support-actions";

export type Ticket = {
  id: string; subject: string; description: string; status: string;
  created_at: string; last_activity_at: string; unread_reply_id: string | null;
};
type Reply = { id: string; from_admin: boolean; body: string; created_at: string };

export function TicketBadge({ status }: { status: string }) {
  const color = status === "Open" ? "bg-amber-50 text-amber-800" : status === "Resolved"
    ? "bg-emerald-50 text-emerald-800" : "bg-blue-50 text-blue-800";
  return <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>
    <span aria-hidden className="size-1.5 rounded-full bg-current" />{status}
  </span>;
}

export function ticketTime(time: string) {
  return new Date(time).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
}

export function SupportThread({ ticket, reporter, children }: { ticket: Ticket; reporter?: string; children?: ReactNode }) {
  const admin = reporter !== undefined;
  const [replies, setReplies] = useState<Reply[]>([]);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const request = useRef("");
  const list = useRef<HTMLDivElement>(null);
  const active = useRef<AbortController | null>(null);
  const acknowledged = useRef("");
  const refresh = useCallback(async () => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    const db = createClient();
    const { data, error } = await db.from("support_replies")
      .select("id,from_admin,body,created_at").eq("ticket_id", ticket.id)
      .order("created_at").order("id").abortSignal(controller.signal);
    if (controller.signal.aborted) return;
    setLoaded(true);
    setFailed(Boolean(error));
    if (!data) return;
    setReplies(data);
    const last = data.at(-1);
    if (!admin && last?.from_admin && last.id !== acknowledged.current && !document.hidden) {
      const result = await db.rpc("read_support_reply", { p_ticket: ticket.id, p_reply: last.id });
      if (!result.error) {
        acknowledged.current = last.id;
        window.dispatchEvent(new Event("support-updated"));
      }
    }
  }, [ticket.id, admin]);

  useEffect(() => {
    const initial = window.setTimeout(refresh, 0);
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 20000);
    return () => { clearTimeout(initial); clearInterval(timer); active.current?.abort(); };
  }, [refresh]);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [replies.length]);

  function send() {
    if (pending || !body.trim()) return;
    request.current ||= crypto.randomUUID();
    const form = new FormData();
    form.set("ticket", ticket.id);
    form.set("id", request.current);
    form.set("body", body);
    setError("");
    start(async () => {
      try {
        const message = await sendSupportReply(form);
        if (message) return setError(message);
        request.current = "";
        setBody("");
        setSent(true);
        window.dispatchEvent(new Event("support-updated"));
        await refresh();
      } catch {
        setError("Connection interrupted. Retry to confirm delivery.");
      }
    });
  }

  return <div className="text-sm font-normal">
    <div ref={list} className="max-h-[40dvh] space-y-4 overflow-y-auto overscroll-contain py-4 pr-1 [overflow-wrap:anywhere]">
      <div className="rounded-2xl rounded-tl-sm bg-brand-canvas p-4">
        <p className="mb-2 text-xs text-text-secondary"><strong className="text-brand-primary">{reporter ?? "You"}</strong> · {ticketTime(ticket.created_at)}</p>
        <p className="whitespace-pre-wrap leading-relaxed text-text-primary">{ticket.description}</p>
        {children}
      </div>
      {!loaded && <p role="status" className="text-xs text-text-secondary">Loading replies…</p>}
      {replies.map(reply => {
        const mine = reply.from_admin === admin;
        return <div key={reply.id} className={`w-fit max-w-[90%] rounded-2xl px-4 py-3 ${mine ? "ml-auto rounded-br-sm bg-brand-primary text-white" : "rounded-bl-sm bg-brand-canvas text-text-primary"}`}>
          <p className={`mb-1.5 text-xs ${mine ? "text-blue-100" : "text-text-secondary"}`}>
            <strong>{reply.from_admin ? "After Five Support" : reporter ?? "You"}</strong> · {ticketTime(reply.created_at)}
          </p>
          <p className="whitespace-pre-wrap leading-relaxed">{reply.body}</p>
        </div>;
      })}
      {failed && <p role="alert" className="text-red-700">Couldn’t load replies. <button type="button" className="underline" onClick={() => void refresh()}>Retry</button></p>}
    </div>
    <form onSubmit={event => { event.preventDefault(); send(); }} className="rounded-xl border border-brand-border p-3 focus-within:border-brand-primary">
      <textarea aria-label="Reply" rows={3} maxLength={4000} required value={body} disabled={pending}
        placeholder={admin ? `Reply to ${reporter}…` : "Reply to After Five Support…"}
        onChange={e => { setBody(e.target.value); request.current = ""; setSent(false); setError(""); }}
        className="block w-full resize-y bg-transparent text-sm text-text-primary outline-none" />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span role="status" className="text-xs text-text-secondary">{sent ? "Reply sent" : ticket.status === "Resolved" ? "Replying reopens this report" : `${body.length} / 4000`}</span>
        <button disabled={pending || !body.trim()} className="inline-flex items-center gap-2 rounded-lg bg-brand-primary px-4 py-2.5 font-semibold text-white hover:bg-brand-hover disabled:opacity-50">
          <Send size={15} />{pending ? "Sending…" : "Send reply"}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
    </form>
  </div>;
}
