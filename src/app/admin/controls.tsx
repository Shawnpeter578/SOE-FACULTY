"use client";

import { useActionState } from "react";
import { LockKeyhole } from "lucide-react";
import { login } from "@/app/(auth)/login/actions";
import { updateTicket } from "@/app/(dashboard)/support-actions";

const field = "rounded-xl border border-brand-border bg-white px-3 py-2.5 text-sm font-normal outline-brand-primary";
const button = "rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60";

export function AdminLogin() {
  const [state, submit, pending] = useActionState(login, { error: null });
  return <main className="grid min-h-dvh place-items-center bg-brand-canvas p-5 text-brand-primary">
    <form action={submit} className="w-full max-w-sm space-y-5 rounded-2xl border border-brand-border bg-white p-7 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-bold"><LockKeyhole size={17} /> DayzMark</div>
      <h1 className="text-2xl font-bold tracking-tight">Admin sign in</h1>
      <input type="hidden" name="role" value="Admin" />
      <label className="block text-sm font-semibold">Email
        <input type="email" name="email" autoComplete="username" required className={field + " mt-2 block w-full"} />
      </label>
      <label className="block text-sm font-semibold">Password
        <input type="password" name="password" autoComplete="current-password" required className={field + " mt-2 block w-full"} />
      </label>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className={button + " w-full"}>{pending ? "Signing in…" : "Sign in to support inbox"}</button>
    </form>
  </main>;
}

export function TicketStatus({ id, status }: { id: string; status: string }) {
  const [error, submit, pending] = useActionState(updateTicket, "");
  return <form action={submit} className="mt-5 flex flex-wrap items-center gap-2">
    <input type="hidden" name="id" value={id} />
    <input type="hidden" name="previous" value={status} />
    <select name="status" aria-label="Report status" defaultValue={status} className={field}>
      <option>Open</option><option>In progress</option><option>Resolved</option>
    </select>
    <button disabled={pending} className={button}>{pending ? "Saving…" : "Save status"}</button>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </form>;
}
