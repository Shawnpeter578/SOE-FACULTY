"use client";

import Link, { useLinkStatus } from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { DraftsContext } from "./drafts";
import { ChevronRight, Plus, Search, Upload, UsersRound, X } from "lucide-react";
import { createContext, useContext, startTransition, useActionState, useRef, useState, type ReactNode } from "react";
import { COMMITTEE_FILE_ACCEPT } from "@/lib/validation/committee-attachments";
import { CreateCommitteeForm } from "./forms";
import { submitCommitteeUpdate } from "./actions";

const panel = "min-w-0 rounded-2xl border border-brand-border bg-white";
const control = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 text-sm font-semibold text-brand-primary hover:bg-brand-selected focus-visible:outline-2 focus-visible:outline-brand-primary";
const primary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary";
const dialogClass = "m-auto w-[min(30rem,calc(100%-2rem))] rounded-2xl border border-brand-border bg-white p-5 text-brand-primary shadow-xl backdrop:bg-brand-hover/65 sm:p-6";

type CommitteeItem = { id: string; name: string; assigned: boolean; preview: string; time?: string };

const TeamContext = createContext<{ showTeam: boolean; setShowTeam: (visible: boolean) => void } | null>(null);

function SwitchIndicator() {
  const { pending } = useLinkStatus();
  return pending ? <span role="status" className="size-4 shrink-0 rounded-full border-2 border-brand-primary border-t-transparent motion-safe:animate-spin"><span className="sr-only">Opening committee</span></span> : null;
}

export function FacultyCommitteePanels({ eventId, items, children }: {
  eventId: string; items: CommitteeItem[]; children: ReactNode;
}) {
  const { committeeId } = useParams<{ committeeId?: string }>();
  const selectedId = committeeId ?? items[0]?.id;
  const filesOnly = useSearchParams().get("view") === "files";
  const router = useRouter();
  const committeeHref = (id: string) => `/faculty/committees/${eventId}/${id}${filesOnly ? "?view=files" : ""}`;
  const [drafts] = useState(() => new Map<string, string>());
  const [query, setQuery] = useState("");
  const [showTeam, setShowTeam] = useState(true);
  const [creation, setCreation] = useState({ key: 0, name: "" });
  const [created, setCreated] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const matching = items.filter((item) => item.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  function openCreate(name = "") {
    setCreation((previous) => ({ key: previous.key + 1, name }));
    setCreated(false);
    dialog.current?.showModal();
  }

  return (
    <div className="@container">
      <div className={`grid min-w-0 gap-4 @min-[42rem]:grid-cols-[minmax(11rem,0.82fr)_minmax(0,2fr)] ${selectedId && showTeam ? "@min-[50rem]:grid-cols-[minmax(11rem,1fr)_minmax(0,2fr)_minmax(12rem,1fr)]" : ""}`}>
        <aside className={`${panel} flex flex-col gap-3 p-3 @min-[42rem]:h-[max(29rem,calc(100dvh-16rem))] sm:p-4`} aria-labelledby="owner-committees-heading">
          <div className="flex items-center gap-2">
            <h2 id="owner-committees-heading" className="sr-only flex-1 font-bold text-brand-primary @min-[42rem]:not-sr-only">Committees</h2>
            {selectedId && <select aria-label="Switch committee" value={selectedId}
              onChange={(event) => router.push(committeeHref(event.target.value), { scroll: false })}
              className="min-h-10 min-w-0 flex-1 rounded-xl bg-brand-selected px-3 text-sm font-semibold text-brand-primary @min-[42rem]:hidden">
              {items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>}
            <span className="hidden text-xs font-semibold text-text-secondary @min-[42rem]:block">{items.length}</span>
            <button type="button" onClick={() => openCreate()} className={control} aria-label="New committee"><Plus size={15} aria-hidden="true" />New</button>
          </div>
          <label className="hidden min-h-10 items-center gap-2 rounded-xl border border-brand-border px-3 text-text-secondary focus-within:border-brand-primary @min-[42rem]:flex">
            <Search size={17} className="shrink-0" aria-hidden="true" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search committees" placeholder="Search committees" className="min-w-0 flex-1 text-sm outline-none" />
          </label>
          <nav aria-label="Committees for this event" className="hidden min-h-0 flex-1 space-y-1 overflow-y-auto @min-[42rem]:block">
            {matching.map((item) => (
              <Link key={item.id} scroll={false} href={committeeHref(item.id)} aria-current={item.id === selectedId ? "page" : undefined} className={`relative flex min-h-14 transition-colors items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-brand-primary focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-brand-primary ${item.id === selectedId ? "bg-brand-selected before:absolute before:inset-y-3 before:left-0 before:w-0.5 before:rounded-full before:bg-brand-primary" : "hover:bg-brand-canvas"}`}>
                <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-xl text-xs font-bold ${item.assigned ? "bg-brand-selected" : "bg-warning-bg text-amber-900"}`}>{Array.from(item.name.trim())[0]?.toLocaleUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="min-w-0 flex-1 truncate font-semibold" title={item.name}>{item.name}</span>
                    {item.time && <span className="shrink-0 text-[10px] text-text-secondary">{item.time}</span>}
                  </span>
                  {!item.assigned ? <span className="mt-1 inline-block rounded-md bg-warning-bg px-1.5 py-0.5 text-[11px] font-medium text-amber-900">Needs co-faculty</span>
                    : <span className="mt-0.5 block truncate text-xs text-text-secondary" title={item.preview}>{item.preview}</span>}
                </span>
                <SwitchIndicator />
              </Link>
            ))}
            {query.trim() && !matching.length && <p className="p-2 text-sm text-text-secondary">No matching committees.</p>}
          </nav>
          {created && <p role="status" className="text-sm text-emerald-800">Committee created.</p>}
        </aside>

        {selectedId ? (
          <TeamContext.Provider value={{ showTeam, setShowTeam }}>
            <DraftsContext.Provider value={drafts}>{children}</DraftsContext.Provider>
          </TeamContext.Provider>
        ) : <section aria-label="Get started with committees" className={`${panel} flex min-h-[25rem]`}>
          <div className="m-auto max-w-lg px-5 py-10 text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand-selected text-brand-primary"><UsersRound size={25} aria-hidden="true" /></span>
            <h2 className="mt-4 text-2xl font-bold text-brand-primary">Create your first committee</h2>
            <p className="mt-2 text-sm text-text-secondary">Create a team for this event, assign co-faculty, and start sharing plans and files.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">{["Food", "Stage", "Logistics"].map((name) => <button key={name} type="button" onClick={() => openCreate(name)} className={control}>{name}</button>)}</div>
            <button type="button" onClick={() => openCreate()} className={`${primary} mt-4`}><Plus size={17} aria-hidden="true" />New committee</button>
          </div>
        </section>}
      </div>
      <dialog ref={dialog} className={dialogClass} aria-labelledby="new-committee-title">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div><h2 id="new-committee-title" className="text-xl font-bold">New committee</h2><p className="mt-1 text-sm text-text-secondary">Give this team a name and describe what it will handle.</p></div>
          <button type="button" onClick={() => dialog.current?.close()} className="rounded-lg p-2 hover:bg-brand-selected" aria-label="Close new committee"><X size={18} aria-hidden="true" /></button>
        </div>
        <CreateCommitteeForm key={creation.key} eventId={eventId} initialName={creation.name} onCreated={() => { setQuery(""); setCreated(true); dialog.current?.close(); }} />
      </dialog>
    </div>
  );
}

export function CommitteeContent({ team, children }: { team: ReactNode; children: ReactNode }) {
  const { showTeam, setShowTeam } = useContext(TeamContext)!;
  const showButton = useRef<HTMLButtonElement>(null);
  const closeTeamButton = useRef<HTMLButtonElement>(null);
  return <>
    <section aria-label="Committee conversation and files" className={`${panel} flex h-[max(29rem,70dvh)] flex-col overflow-y-auto @min-[42rem]:h-[max(29rem,calc(100dvh-16rem))]`}>
      {team && !showTeam && <div className="flex justify-end px-4 pt-3"><button ref={showButton} type="button" onClick={() => { setShowTeam(true); requestAnimationFrame(() => closeTeamButton.current?.focus()); }} className={control}>Show team</button></div>}
      {children}
    </section>
    {team && <aside hidden={!showTeam} className={`${panel} overflow-y-auto p-4 @min-[50rem]:h-[max(29rem,calc(100dvh-16rem))] @min-[42rem]:col-start-2 @min-[50rem]:col-start-3`} aria-label="Committee team">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="font-bold text-brand-primary">Committee team</h2>
        <button ref={closeTeamButton} type="button" onClick={() => { setShowTeam(false); requestAnimationFrame(() => showButton.current?.focus()); }} className="grid size-8 shrink-0 place-items-center rounded-md text-brand-primary hover:bg-brand-selected focus-visible:outline-2 focus-visible:outline-brand-primary" aria-label="Hide team"><ChevronRight size={17} aria-hidden="true" /></button>
      </div>
      {team}
    </aside>}
  </>;
}

export function FacultyFileUpload({ committeeId }: { committeeId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, submit, pending] = useActionState(async (previous: { success: boolean; message: string }, attachment: File) => {
    const data = new FormData();
    data.set("kind", "MESSAGE");
    data.set("file", attachment);
    const response = await submitCommitteeUpdate(committeeId, previous, data);
    if (response.success) {
      setFile(null);
      if (input.current) input.current.value = "";
      dialog.current?.close();
    }
    return response;
  }, { success: false, message: "" });

  return <>
    <button type="button" onClick={() => dialog.current?.showModal()} className={primary}><Upload size={15} aria-hidden="true" />Upload file</button>
    <dialog ref={dialog} aria-labelledby="committee-upload-title" className={dialogClass} onCancel={(event) => { if (pending) event.preventDefault(); }}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="committee-upload-title" className="text-xl font-bold">Upload file</h2>
        <button type="button" disabled={pending} onClick={() => dialog.current?.close()} aria-label="Close upload" className="rounded-lg p-2 hover:bg-brand-selected"><X size={18} aria-hidden="true" /></button>
      </div>
      <label className="mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-brand-primary/50 bg-brand-canvas p-6 text-center focus-within:outline-2 focus-within:outline-brand-primary"
        onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (!pending && event.dataTransfer.files[0]) setFile(event.dataTransfer.files[0]); }}>
        <Upload size={22} aria-hidden="true" />
        <span className="max-w-full break-all text-sm font-semibold">{file?.name ?? "Drop a file here or choose a file"}</span>
        <span className="text-xs text-text-secondary">Documents and images up to 10 MB</span>
        <input ref={input} type="file" aria-label="Choose a file" accept={COMMITTEE_FILE_ACCEPT} disabled={pending} className="sr-only" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
      </label>
      {pending && <div className="mt-3 rounded-xl bg-brand-selected p-3">
        <p role="status" className="break-all text-sm text-brand-primary">Uploading {file?.name}…</p>
        <progress aria-label="Uploading file" className="mt-2 block h-1.5 w-full accent-brand-primary" />
      </div>}
      {!pending && result.message && !result.success && <p role="alert" className="mt-3 text-sm text-red-700">{result.message}</p>}
      <div className="mt-4 flex justify-end">
        <button type="button" className={primary} disabled={!file || pending} onClick={() => { if (file && !pending) startTransition(() => submit(file)); }}>{pending ? "Uploading…" : "Share file"}</button>
      </div>
    </dialog>
    {result.success && !pending && <span role="status" className="sr-only">File uploaded.</span>}
  </>;
}
