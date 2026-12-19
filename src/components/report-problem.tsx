"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { IMAGE_ACCEPT } from "@/lib/validation/image";
import { validateScreenshots } from "@/lib/support-screenshots";
import { ArrowLeft, CheckCircle2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SupportThread, TicketBadge, ticketTime, type Ticket } from "./support-thread";
import { submitReport } from "@/app/(dashboard)/support-actions";

const field = "mt-1.5 block w-full rounded-xl border border-brand-border bg-white px-3 py-2.5 text-sm font-normal outline-brand-primary";
const primary = "rounded-xl bg-brand-primary px-5 py-3 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60";

export default function ReportProblem({ children, className }: { children: ReactNode; className: string }) {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const requestId = useRef("");
  const [receipt, setReceipt] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [files, setFiles] = useState<File[]>([]);
  const [checking, setChecking] = useState(false);
  const busy = pending || checking;
  const [history, setHistory] = useState(false);
  const [selected, setSelected] = useState("");
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [historyError, setHistoryError] = useState(false);
  const current = tickets?.find(ticket => ticket.id === selected);

  useEffect(() => {
    const db = createClient();
    const controller = new AbortController();
    async function load() {
      if (document.hidden) return;
      if (!history) {
        const { count } = await db.from("support_tickets").select("id", { head: true, count: "exact" })
          .not("unread_reply_id", "is", null).abortSignal(controller.signal);
        if (!controller.signal.aborted && count !== null) setUnread(count);
        return;
      }
      const { data, error } = await db.from("support_tickets")
        .select("id,subject,description,status,created_at,last_activity_at,unread_reply_id")
        .order("last_activity_at", { ascending: false }).abortSignal(controller.signal);
      if (controller.signal.aborted) return;
      setHistoryError(Boolean(error));
      if (data) {
        setTickets(data);
        setUnread(data.filter(ticket => ticket.unread_reply_id).length);
      }
    }
    void load();
    const timer = window.setInterval(load, history ? 20000 : 60000);
    window.addEventListener("support-updated", load);
    window.addEventListener("focus", load);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("support-updated", load);
      window.removeEventListener("focus", load);
    };
  }, [history]);

  async function addFiles(selected: File[]) {
    setChecking(true);
    try {
      const next = [...files, ...selected];
      const result = await validateScreenshots(next);
      setError(result.error ?? "");
      if (result.images) setFiles(next);
    } catch {
      setError("Couldn’t read the selected image. Please choose another.");
    } finally {
      setChecking(false);
    }
  }

  function send(form: FormData) {
    requestId.current ||= crypto.randomUUID();
    form.set("id", requestId.current);
    form.set("path", path);
    for (const file of files) form.append("screenshots", file);
    setError("");
    startTransition(async () => {
      try {
        const result = await submitReport(form);
        if (result.receipt) {
          setFiles([]);
          setReceipt(result.receipt);
        }
        else setError(result.error ?? "Please try again.");
      } catch {
        setError("Connection interrupted. Retry to confirm your report.");
      }
    });
  }

  return <>
    <button type="button" className={className} onClick={() => { setHistory(unread > 0); dialog.current?.showModal(); }}>
      {children}
      {unread > 0 && <span className="ml-1 inline-flex rounded-full bg-brand-primary px-2 py-0.5 text-xs font-semibold text-white">{unread} new</span>}
    </button>
    <dialog ref={dialog} aria-label="After Five help center"
      onCancel={(event) => { if (busy) event.preventDefault(); }}
      onClose={() => { setHistory(false); setSelected(""); setTickets(null); setReceipt(""); setError(""); setFiles([]); requestId.current = ""; }}
      className="m-auto max-h-[90dvh] w-[min(35rem,calc(100%-2rem))] overflow-y-auto rounded-2xl bg-white p-5 text-left text-brand-primary shadow-xl backdrop:bg-slate-950/40 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Help center</h2>
        <button type="button" aria-label="Close" disabled={busy} onClick={() => dialog.current?.close()} className="rounded-lg p-2 hover:bg-brand-selected"><X size={18} /></button>
      </div>
      {!receipt && <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-brand-canvas p-1 text-sm font-semibold">
        <button type="button" disabled={busy} aria-pressed={!history} onClick={() => { setHistory(false); setSelected(""); }}
          className="rounded-lg p-2.5 aria-pressed:bg-white aria-pressed:shadow-sm">Report a problem</button>
        <button type="button" disabled={busy} aria-pressed={history} onClick={() => setHistory(true)}
          className="rounded-lg p-2.5 aria-pressed:bg-white aria-pressed:shadow-sm">My reports{unread ? ` (${unread})` : ""}</button>
      </div>}
      {history && <div className="text-sm font-normal">
        {current ? <>
          <button type="button" className="mb-3 inline-flex items-center gap-1.5 font-semibold" onClick={() => setSelected("")}><ArrowLeft size={15} />All reports</button>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold [overflow-wrap:anywhere]">{current.subject}</h3>
            <TicketBadge status={current.status} />
          </div>
          <SupportThread key={current.id} ticket={current} />
        </> : historyError ? <p role="alert">Couldn’t load reports. <button className="underline" type="button" onClick={() => window.dispatchEvent(new Event("support-updated"))}>Retry</button></p>
          : !tickets ? <p role="status">Loading reports…</p>
          : !tickets.length ? <p className="py-8 text-center text-text-secondary">Your reports and support replies will appear here.</p>
          : tickets.map(ticket => <button key={ticket.id} type="button" onClick={() => setSelected(ticket.id)}
            className="flex w-full items-center justify-between gap-3 rounded-xl p-3 text-left hover:bg-brand-canvas">
            <span className="min-w-0">
              <span className="block truncate font-semibold">{ticket.subject}</span>
              <span className="text-xs text-text-secondary">#{ticket.id.slice(0, 8).toUpperCase()} · {ticketTime(ticket.last_activity_at)}</span>
              {ticket.unread_reply_id && <span className="block text-xs font-bold text-blue-700">New reply</span>}
            </span>
            <TicketBadge status={ticket.status} />
          </button>)}
      </div>}
      {receipt ? <div role="status" className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto text-emerald-700" size={38} />
        <h2 className="text-xl font-bold">Report submitted</h2>
        <p className="text-sm text-text-secondary">The After Five team received your report. Your reference is <strong>#{receipt}</strong>.</p>
        <p className="text-sm text-text-secondary">Find replies in Help center → My reports.</p>
        <button type="button" className={primary} onClick={() => dialog.current?.close()}>Done</button>
      </div> : <form hidden={history} onSubmit={(event) => {
        event.preventDefault();
        send(new FormData(event.currentTarget));
      }} onChange={() => { requestId.current = ""; }} className="space-y-4 text-sm font-semibold">
        <fieldset disabled={busy} className="space-y-4">
          <label className="block">Category
            <select name="category" className={field}><option>App issue</option><option>Complaint</option><option>Other</option></select>
          </label>
          <label className="block">Subject
            <input name="subject" required maxLength={120} placeholder="Briefly summarize the problem" className={field} />
          </label>
          <label className="block">Details
            <textarea name="description" required rows={5} maxLength={4000} placeholder="What happened? Include any steps or error messages that might help." className={field} />
          </label>
          <label className="block">Screenshots <span className="font-normal text-text-secondary">(optional)</span>
            <input type="file" multiple accept={IMAGE_ACCEPT} disabled={files.length >= 3}
              className="mt-2 block w-full text-xs font-normal file:mr-3 file:rounded-lg file:bg-brand-selected file:px-3 file:py-2 file:font-semibold file:text-brand-primary disabled:opacity-50"
              onChange={(event) => {
                const selected = Array.from(event.currentTarget.files ?? []);
                event.currentTarget.value = "";
                void addFiles(selected);
              }} />
            <span className="mt-1 block text-xs font-normal text-text-secondary">Up to 3 JPG, PNG or WebP images · 3 MB each · 4 MB total</span>
          </label>
          {files.map((file, index) => <Screenshot key={index} file={file} remove={() => {
            requestId.current = "";
            setFiles(files.filter((_, i) => i !== index));
            setError("");
          }} />)}
        </fieldset>
        <p className="text-xs font-normal leading-relaxed text-text-secondary">Your name, account email, role and current page will go to the After Five support team. Leave out passwords and sign-in codes.</p>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" disabled={busy} onClick={() => dialog.current?.close()} className="rounded-xl border border-brand-border px-4 hover:bg-brand-selected">Cancel</button>
          <button disabled={busy} className={primary}>{pending ? "Submitting…" : "Submit report"}</button>
        </div>
      </form>}
    </dialog>
  </>;
}

function Screenshot({ file, remove }: { file: File; remove: () => void }) {
  const preview = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const canvas = preview.current;
      if (!canvas) return;
      const scale = Math.min(canvas.width / image.width, canvas.height / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      const context = canvas.getContext("2d");
      context?.clearRect(0, 0, canvas.width, canvas.height);
      context?.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    };
    image.src = url;
    return () => {
      image.onload = null;
      URL.revokeObjectURL(url);
    };
  }, [file]);
  return <div className="flex items-center gap-3 rounded-xl border border-brand-border p-2">
    <canvas ref={preview} width={144} height={96} aria-hidden="true" className="h-12 w-18 rounded-md" />
    <span className="min-w-0 flex-1 truncate text-xs">{file.name}</span>
    <button type="button" onClick={remove} aria-label={"Remove " + file.name} className="rounded-lg p-2 hover:bg-brand-selected"><X size={16} /></button>
  </div>;
}
