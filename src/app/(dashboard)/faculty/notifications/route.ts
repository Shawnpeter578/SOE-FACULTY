import { createHash } from "node:crypto";
import { z } from "zod";
import { requireRole } from "@/lib/auth/guard";
import { createClient } from "@/lib/supabase/server";
import { coFacultyItems, getNotificationItems, recentNotificationCount, type ApprovalDocument, type CommitteeUpload, type DeanReview, type PrintedLetter, type TeamUpdate, type ViceChancellorDecision } from "./notification-items";

type ReadResult<T> = { data: T[] | null; error: { code: string } | null };
const headers = { "Cache-Control": "private, no-store" };
type Database = Awaited<ReturnType<typeof createClient>>;
type Team = { id: string; name: string; event_title: string };

function versionOf(...values: unknown[]) {
  return createHash("sha256").update(JSON.stringify(values)).digest("hex");
}

// With no event ID the RPC only returns the signed-in coordinator's teams.
// A supplied event ID is restricted to the event owner by the same RPC.
async function teamsFor(supabase: Database, eventId: string | null) {
  const { data, error } = await supabase.rpc("list_event_committees", { p_event_id: eventId, p_committee_id: null });
  if (error) throw new Error("Could not load committee membership.");
  return (data ?? []) as Team[];
}

async function coFacultyFeed(supabase: Database, facultyId: string, all: boolean) {
  const [teams, assignments] = await Promise.all([
    teamsFor(supabase, null),
    supabase.rpc("list_event_coordinators", { p_event_id: null }).select("id,progress,due_date,responsibilities").order("id"),
  ]);
  const updates = teams.length ? await readUpdates<TeamUpdate>((from, to) => supabase.from("event_committee_updates")
    .select("id,committee_id,submitted_by,submitted_by_name,details,file_name,created_at")
    .in("committee_id", teams.map((team) => team.id)).neq("submitted_by", facultyId)
    .eq("file_removed", false).order("created_at", { ascending: false }).order("id")
    .range(from, to).overrideTypes<TeamUpdate[], { merge: false }>(), all) : [];
  const items = coFacultyItems(facultyId, teams, updates);
  return { facultyId, items, version: versionOf(teams, assignments.data, items.slice(0, recentNotificationCount)) };
}

async function leadActivity(supabase: Database, facultyId: string, eventId: string | null) {
  if (!eventId || !z.uuid().safeParse(eventId).success) {
    const { data } = await supabase.from("event_proposals").select("id,updated_at")
      .eq("created_by", facultyId).order("updated_at", { ascending: false }).order("id").limit(1);
    return data;
  }
  const teams = await teamsFor(supabase, eventId);
  if (!teams.length) return [];
  const { data, count } = await supabase.from("event_committee_updates")
    .select("id", { count: "exact" }).in("committee_id", teams.map((team) => team.id))
    .eq("file_removed", false).order("created_at", { ascending: false }).order("id").limit(1);
  return [teams, data, count];
}

async function readUpdates<T>(query: (from: number, to: number) => PromiseLike<ReadResult<T>>, all: boolean, optional = false) {
  const size = all ? 200 : recentNotificationCount;
  const rows: T[] = [];
  for (let start = 0; ; start += size) {
    const { data, error } = await query(start, start + size - 1);
    if (error) {
      // Earlier installations have Dean reviews and file uploads but no VC decision columns.
      if (optional && ["42703", "PGRST202", "PGRST204"].includes(error.code)) return [];
      throw new Error(`Notification lookup failed (${error.code}).`);
    }
    rows.push(...(data ?? []));
    if (!all || (data?.length ?? 0) < size) return rows;
  }
}

export async function GET(request: Request) {
  const faculty = await requireRole(["FACULTY"]);
  const supabase = await createClient();
  const params = new URL(request.url).searchParams;
  const all = params.get("view") === "all";

  try {
    if (params.get("workspace") === "co-faculty") {
      return Response.json(await coFacultyFeed(supabase, faculty.id, all), { headers });
    }
    const [reviews, letters, decisions, documents, uploads, changes] = await Promise.all([
      readUpdates<DeanReview>((from, to) => supabase.from("proposal_reviews")
        .select("id, proposal_id, action, note, created_at, proposal:event_proposals!inner(title, created_by)")
        .eq("proposal.created_by", faculty.id).order("created_at", { ascending: false }).order("id", { ascending: true })
        .range(from, to).overrideTypes<DeanReview[], { merge: false }>(), all),
      readUpdates<PrintedLetter>((from, to) => supabase.from("events")
        .select("id, proposal_id, title, letter_printed_at")
        .eq("created_by", faculty.id).not("letter_printed_at", "is", null)
        .order("letter_printed_at", { ascending: false }).order("id", { ascending: true })
        .range(from, to).overrideTypes<PrintedLetter[], { merge: false }>(), all, true),
      readUpdates<ViceChancellorDecision>((from, to) => supabase.from("events")
        .select("id, proposal_id, title, vc_decision, vc_note, vc_decided_at")
        .eq("created_by", faculty.id).not("vc_decided_at", "is", null)
        .order("vc_decided_at", { ascending: false }).order("id", { ascending: true })
        .range(from, to).overrideTypes<ViceChancellorDecision[], { merge: false }>(), all, true),
      readUpdates<ApprovalDocument>((from, to) => supabase.from("events")
        .select("id, proposal_id, title, vc_document_uploaded_at")
        .eq("created_by", faculty.id).not("vc_document_uploaded_at", "is", null).not("vc_approval_document_path", "is", null)
        .order("vc_document_uploaded_at", { ascending: false }).order("id", { ascending: true })
        .range(from, to).overrideTypes<ApprovalDocument[], { merge: false }>(), all),
      readUpdates<CommitteeUpload>(async (from, to) => {
        const { data, error } = await supabase.rpc("committee_upload_notifications")
          .order("created_at", { ascending: false }).order("id", { ascending: true })
          .range(from, to).overrideTypes<CommitteeUpload[], { merge: false }>();
        return { data: Array.isArray(data) ? data : null, error };
      }, all, true),
      leadActivity(supabase, faculty.id, params.get("event")),
    ]);
    const items = getNotificationItems(reviews, letters, decisions, documents, uploads);
    const recent = items.slice(0, recentNotificationCount);
    return Response.json({ facultyId: faculty.id, items: all ? items : recent, version: versionOf(changes, recent) }, { headers });
  } catch (error) {
    console.error("Unable to load faculty notifications:", error);
    return Response.json({ error: "Unable to load notifications." }, { status: 500, headers });
  }
}
