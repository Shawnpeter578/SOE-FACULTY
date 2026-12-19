"use client";

import { AfterFive } from "@/components/after-five";
import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, RefreshCw, ShieldCheck } from "lucide-react";
import { login } from "@/app/(auth)/login/actions";
import { updateTicket } from "@/app/(dashboard)/support-actions";

const field = "rounded-xl border border-brand-border bg-white px-3 py-2.5 text-sm font-normal outline-brand-primary";
const button = "rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60";

export function AdminLogin() {
  const [state, submit, pending] = useActionState(login, { error: null });
  return <main className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_top,#e1e9fa,#f5f7fb_65%)] p-5 text-brand-primary">
    <form action={submit} className="w-full max-w-[26rem] space-y-5 rounded-3xl border border-brand-border bg-white p-7 shadow-[0_16px_64px_#15296112] sm:p-9">
      <div className="flex items-center justify-between"><AfterFive /><ShieldCheck size={24} /></div>
      <div className="border-t border-brand-border pt-6">
        <h1 className="text-2xl font-bold tracking-tight">Admin sign in</h1>
        <p className="mt-1.5 text-sm text-text-secondary">Sign in to review reports and reply to users.</p>
      </div>
      <input type="hidden" name="role" value="Admin" />
      <label className="block text-sm font-semibold">Email
        <input type="email" name="email" autoComplete="username" required className={field + " mt-2 block w-full"} />
      </label>
      <label className="block text-sm font-semibold">Password
        <input type="password" name="password" autoComplete="current-password" required className={field + " mt-2 block w-full"} />
      </label>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className={button + " flex w-full items-center justify-center gap-2"}>{pending ? "Signing in…" : "Open support inbox"}<ArrowRight size={16} /></button>
    </form>
  </main>;
}

export function RefreshInbox() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return <button type="button" disabled={pending} aria-label="Refresh inbox" title="Refresh inbox"
    onClick={() => start(() => router.refresh())} className="rounded-xl border border-brand-border bg-white p-3 hover:bg-brand-selected">
    <RefreshCw size={17} className={pending ? "animate-spin" : ""} />
  </button>;
}

export function TicketStatus({ id, status }: { id: string; status: string }) {
  const [error, submit, pending] = useActionState(updateTicket, "");
  return <form action={submit} className="mt-5 flex flex-wrap items-center gap-2 border-t border-brand-border pt-4">
    <input type="hidden" name="id" value={id} />
    <input type="hidden" name="previous" value={status} />
    <span className="mr-auto text-xs font-semibold text-text-secondary">Report status</span>
    <select name="status" aria-label="Report status" defaultValue={status} className={field}>
      <option>Open</option><option>In progress</option><option>Resolved</option>
    </select>
    <button disabled={pending} className="rounded-xl border border-brand-border px-3 py-2.5 text-sm font-semibold hover:bg-brand-selected">{pending ? "Saving…" : "Save status"}</button>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </form>;
}
