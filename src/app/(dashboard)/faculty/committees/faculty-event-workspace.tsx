import { cache, Suspense } from "react";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, FileText, Search } from "lucide-react";
import { z } from "zod";
import { getFacultyProfile } from "../session";
import { COMMITTEE_FILES, committeeCoordinators, type CommitteeEvent, type CommitteeUpdate } from "@/lib/event-committees";
import { approvedCommitteeEvents, committeeLoadError, COMMITTEE_UPDATES_PAGE_SIZE, loadCommitteeUpdates, loadEventCommittees } from "@/lib/event-committees-server";
import { createClient } from "@/lib/supabase/server";
import ChatTimeline from "./chat-timeline";
import { ChatMessage } from "./committee-detail";
import { AssignCommitteeForm, CommitteeManagement, CommitteeUpdateForm } from "./forms";
import { CommitteeContent, FacultyFileUpload } from "./faculty-committee-panels";
import { CommitteeAvatar, CommitteeEmpty } from "./workspace-ui";

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const shortDay = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const imageExtensions = ["jpg", "jpeg", "png", "gif", "webp"];
const fileTypes = { all: "All", documents: "Documents", images: "Images" } as const;
type FileType = keyof typeof fileTypes;
type FileRow = Pick<CommitteeUpdate, "id" | "submitted_by_name" | "created_at"> & { file_name: string; file_path: string };
type SearchParams = Record<string, string | string[] | undefined>;
type Supabase = Awaited<ReturnType<typeof createClient>>;

function filesQuery(supabase: Supabase, committeeId: string, filter = "", type: FileType = "all") {
  let query = supabase.from("event_committee_updates")
    .select("id, submitted_by_name, file_name, file_path, created_at", { count: "exact" })
    .eq("committee_id", committeeId).not("file_name", "is", null).not("file_path", "is", null);
  if (filter) query = query.ilike("file_name", `%${filter.replace(/[\\%_]/g, "\\$&")}%`);
  if (type === "images") query = query.or(imageExtensions.map((ext) => `file_path.like.*.${ext}`).join(","));
  if (type === "documents") {
    for (const ext of imageExtensions) query.filter("file_path", "not.like", `%.${ext}`);
  }
  return query.order("created_at", { ascending: false }).order("id");
}

function fileSize(size?: number) {
  if (size === undefined) return "";
  if (size >= 1024 ** 2) return `${(size / 1024 ** 2).toFixed(1)} MB`;
  return size >= 1024 ? `${Math.round(size / 1024)} KB` : `${size} B`;
}

export const loadWorkspace = cache(async (eventId: string) => {
  if (!z.uuid().safeParse(eventId).success) notFound();
  const profile = await getFacultyProfile();
  const supabase = await createClient();
  const [eventResult, committeeResult] = await Promise.all([
    approvedCommitteeEvents(supabase, profile.id).order("start_date").order("title").overrideTypes<CommitteeEvent[], { merge: false }>(),
    loadEventCommittees(supabase, eventId),
  ]);
  if (eventResult.error) throw new Error("Unable to load approved events.");
  const event = eventResult.data.find((item) => item.id === eventId);
  if (!event) notFound();

  const committees = committeeResult.data;
  return { profile, supabase, eventResult, event, committeeResult, committees };
});

async function FileSize({ size }: { size: Promise<string> }) {
  return (await size) || null;
}

export default async function FacultyEventWorkspace({ eventId, committeeId, searchParams }: {
  eventId: string; committeeId?: string; searchParams: SearchParams;
}) {
  if (!z.uuid().safeParse(eventId).success || (committeeId && !z.uuid().safeParse(committeeId).success)) notFound();
  const { committees, committeeResult, profile, supabase } = await loadWorkspace(eventId);
  const selected = committeeId ? committees.find((item) => item.id === committeeId) : committees[0];
  if (committeeId && !selected && !committeeResult.error) notFound();
  const base = `/faculty/committees/${eventId}`;
  const href = selected ? `${base}/${selected.id}` : base;
  const fileHref = `${href}?view=files`;
  const filesOnly = searchParams.view === "files";
  const page = typeof searchParams.page === "string" && /^[1-9][0-9]{0,5}$/.test(searchParams.page) ? Number(searchParams.page) : 1;
  const filter = typeof searchParams.q === "string" ? searchParams.q.trim().slice(0, 120) : "";
  const type = searchParams.type === "images" || searchParams.type === "documents" ? searchParams.type : "all";
  const offset = (page - 1) * COMMITTEE_UPDATES_PAGE_SIZE;
  const [history, listed, recent] = await Promise.all([
    selected && !filesOnly ? loadCommitteeUpdates(supabase, selected.id, page, false) : null,
    selected && filesOnly ? filesQuery(supabase, selected.id, filter, type).range(offset, offset + COMMITTEE_UPDATES_PAGE_SIZE - 1).overrideTypes<FileRow[], { merge: false }>() : null,
    selected ? filesQuery(supabase, selected.id).limit(4).overrideTypes<FileRow[], { merge: false }>() : null,
  ]);

  const sizes = new Map<string, Promise<string>>();
  function sizeLabel(path: string) {
    let size = sizes.get(path);
    if (!size) {
      size = supabase.storage.from(COMMITTEE_FILES).info(path).then(({ data }) => (
        typeof data?.size === "number" ? fileSize(data.size) : ""
      )).catch(() => "");
      sizes.set(path, size);
    }
    return <Suspense fallback={null}><FileSize size={size} /></Suspense>;
  }
  const updates = [...(history?.data ?? [])].reverse();
  const coordinators = selected ? committeeCoordinators(selected) : [];
  const activeResult = filesOnly ? listed : history;
  const count = activeResult?.count ?? 0;
  function filesLink(nextType: FileType, nextPage = 1) {
    const query = new URLSearchParams({ view: "files" });
    if (filter) query.set("q", filter);
    if (nextType !== "all") query.set("type", nextType);
    if (nextPage > 1) query.set("page", String(nextPage));
    return `${href}?${query}`;
  }

  return (
    <CommitteeContent team={selected && <div key={selected.id} className="space-y-5">
      <div className="flex items-center gap-2.5"><CommitteeAvatar name={selected.owner_name} /><div className="min-w-0"><p className="break-words text-sm font-semibold text-brand-primary">{selected.owner_name}</p><p className="text-xs text-text-secondary">Event lead</p></div></div>
      <section aria-label="Co-faculty">
        <h3 className="mb-2 flex justify-between gap-2 text-sm font-bold text-brand-primary">Co-faculty <span className="text-xs font-medium text-text-secondary">{coordinators.length}/2</span></h3>
        <AssignCommitteeForm committeeId={selected.id} coordinators={coordinators} />
      </section>
      <section aria-label="Recent shared files">
        <div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-sm font-bold text-brand-primary">Shared files</h3><Link scroll={false} href={fileHref} className="text-xs font-semibold text-brand-primary hover:underline">View all</Link></div>
        {recent?.data?.length ? <ul className="space-y-2">{recent.data.map((file) => <li key={file.id}>
          <a href={`/faculty/committee-files/${file.id}`} className="flex items-center gap-2 rounded-xl border border-brand-border p-2.5 text-brand-primary hover:bg-brand-selected focus-visible:outline-2 focus-visible:outline-brand-primary" aria-label={`Download ${file.file_name}`}>
            <FileText size={16} className="shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold" title={file.file_name}>{file.file_name}</span><span className="text-xs text-text-secondary">{file.file_path.split(".").at(-1)?.toUpperCase()} {sizeLabel(file.file_path)}</span></span><Download size={15} className="shrink-0" aria-hidden="true" />
          </a>
        </li>)}</ul> : <p className="text-xs text-text-secondary">{recent?.error ? "Files could not be loaded." : "No files shared yet."}</p>}
      </section>
    </div>}>
      {selected && <>
      <div className="px-4 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><h2 className="break-words text-xl font-bold text-brand-primary">{selected.name}</h2>{selected.responsibilities && <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-text-secondary">{selected.responsibilities}</p>}</div>
          <div className="flex items-center gap-1.5">
            <div className="hidden -space-x-1.5 sm:flex"><CommitteeAvatar name={selected.owner_name} />{coordinators.map(({ id, name }) => <CommitteeAvatar key={id} name={name} />)}</div>
            <CommitteeManagement key={selected.id} committeeId={selected.id} name={selected.name} responsibilities={selected.responsibilities} compact />
          </div>
        </div>
        <nav aria-label="Committee views" className="mt-4 grid grid-cols-2 rounded-xl bg-brand-canvas p-1 text-center text-sm font-semibold">
          <Link scroll={false} href={href} aria-current={!filesOnly ? "page" : undefined} className={`rounded-lg px-2 py-2 ${!filesOnly ? "bg-brand-selected text-brand-primary" : "text-text-secondary hover:bg-white"}`}>Chat</Link>
          <Link scroll={false} href={fileHref} aria-current={filesOnly ? "page" : undefined} className={`rounded-lg px-2 py-2 ${filesOnly ? "bg-brand-selected text-brand-primary" : "text-text-secondary hover:bg-white"}`}>Files</Link>
        </nav>
      </div>
      {activeResult?.error ? <p role="status" className="p-4 text-sm text-text-secondary">{committeeLoadError(activeResult.error.code)}</p>
        : filesOnly ? <div className="@container min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Form scroll={false} action={href} className="flex min-h-10 min-w-0 flex-1 basis-40 items-center gap-2 rounded-xl border border-brand-border px-3">
              <input type="hidden" name="view" value="files" /><input type="hidden" name="type" value={type} />
              <Search size={17} className="shrink-0 text-text-secondary" aria-hidden="true" />
              <input key={filter} type="search" name="q" defaultValue={filter} maxLength={120} aria-label="Search files" placeholder="Search files" className="min-w-0 flex-1 text-sm outline-none" />
              <button type="submit" aria-label="Apply file search" className="text-xs font-semibold text-brand-primary">Search</button>
            </Form>
            <FacultyFileUpload key={selected.id} committeeId={selected.id} />
          </div>
          <nav className="flex flex-wrap gap-2" aria-label="File types">{(Object.keys(fileTypes) as FileType[]).map((item) => <Link key={item} href={filesLink(item)} aria-current={item === type ? "true" : undefined} className={`rounded-lg border border-brand-border px-3 py-1.5 text-xs font-semibold ${item === type ? "bg-brand-selected text-brand-primary" : "text-text-secondary hover:bg-brand-canvas"}`}>{fileTypes[item]}</Link>)}</nav>
          <p className="text-xs text-text-secondary">{count} {count === 1 ? "file" : "files"} · Only shared with this committee</p>
          {listed?.data?.length ? <ul aria-label="Committee files" className="divide-y divide-brand-border">
            <li aria-hidden="true" className="rounded-lg bg-brand-canvas px-2.5 py-2 text-xs font-semibold text-text-secondary @min-[28rem]:grid @min-[28rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_3.5rem_3.25rem_2rem] @min-[28rem]:gap-2.5"><span>Name</span><span className="hidden @min-[28rem]:block">Uploaded by</span><span className="hidden @min-[28rem]:block">Date</span><span className="hidden @min-[28rem]:block">Size</span></li>
            {listed.data.map((file) => <li key={file.id} className="flex min-w-0 items-center gap-2.5 px-2.5 py-3 @min-[28rem]:grid @min-[28rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_3.5rem_3.25rem_2rem]">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <FileText size={17} className="shrink-0 text-brand-primary" aria-hidden="true" />
                <div className="min-w-0"><p className="break-all text-sm font-semibold text-brand-primary">{file.file_name}</p><p className="mt-0.5 break-words text-xs text-text-secondary @min-[28rem]:hidden">{file.submitted_by_name} · {shortDay.format(new Date(file.created_at))} {sizeLabel(file.file_path)}</p></div>
              </div>
              <span className="hidden truncate text-xs text-text-secondary @min-[28rem]:block" title={file.submitted_by_name}>{file.submitted_by_name}</span>
              <time dateTime={file.created_at} className="hidden text-xs text-text-secondary @min-[28rem]:block">{shortDay.format(new Date(file.created_at))}</time>
              <span className="hidden text-xs text-text-secondary @min-[28rem]:block">{sizeLabel(file.file_path)}</span>
              <a href={`/faculty/committee-files/${file.id}`} aria-label={`Download ${file.file_name}`} className="grid size-8 shrink-0 place-items-center rounded-md text-brand-primary hover:bg-brand-selected"><Download size={17} aria-hidden="true" /></a>
            </li>)}
          </ul> : <CommitteeEmpty title={filter || type !== "all" ? "No matching files" : page > 1 ? "No files on this page" : "No files shared yet"}>{filter || type !== "all" ? "Try a different file name or file type." : "Files you upload here or attach in chat appear in this list."}</CommitteeEmpty>}
        </div> : <ChatTimeline compact key={`${selected.id}:${page}`} newestId={updates.at(-1)?.id}>
          {updates.length ? <ol aria-label="Chat history" className="space-y-4">
            {updates.map((update, index) => {
              const date = day.format(new Date(update.created_at));
              const previous = updates[index - 1];
              return <ChatMessage key={update.id} compact update={update} mine={update.submitted_by === profile.id} day={!previous || date !== day.format(new Date(previous.created_at)) ? date : undefined} />;
            })}
          </ol> : <CommitteeEmpty title={page > 1 ? "No messages on this page" : "Start the conversation"}>Share plans, updates and files with your committee.</CommitteeEmpty>}
        </ChatTimeline>}
      {!activeResult?.error && (page > 1 || count > offset + COMMITTEE_UPDATES_PAGE_SIZE) && <nav aria-label="Committee pages" className="flex justify-center gap-3 border-t border-brand-border px-3 py-2 text-xs font-semibold text-brand-primary">
        {count > offset + COMMITTEE_UPDATES_PAGE_SIZE && <Link scroll={false} href={filesOnly ? filesLink(type, page + 1) : `${href}?page=${page + 1}`}>Older {filesOnly ? "files" : "messages"}</Link>}
        {page > 1 && <Link scroll={false} href={filesOnly ? filesLink(type, page - 1) : page === 2 ? href : `${href}?page=${page - 1}`}>Newer {filesOnly ? "files" : "messages"}</Link>}
      </nav>}
      {!filesOnly && <div id="committee-composer" className="mt-auto scroll-mt-4 px-4 pb-4 pt-2"><CommitteeUpdateForm compact key={selected.id} committeeId={selected.id} href={href} confirmFileSent={false} /></div>}
      </>}
    </CommitteeContent>
  );
}
