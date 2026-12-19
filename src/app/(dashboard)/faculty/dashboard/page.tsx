import DashboardClient from "./dashboard-client";
import { getFacultyProfile } from "../session";
import { createClient } from "@/lib/supabase/server";

export default async function FacultyDashboardPage() {
  const profile = await getFacultyProfile();
  const supabase = await createClient();

  const [proposalsResult, eventsResult, reports] = await Promise.all([
    supabase
      .from("event_proposals")
      .select("id, title, venue, start_date, end_date, status, estimated_budget, created_at, review_note")
      .eq("created_by", profile.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("events")
      .select("id, proposal_id, title, venue, start_date, end_date, status, letter_printed_at, vc_note")
      .eq("created_by", profile.id)
      .order("start_date", { ascending: true }),
    supabase.from("event_report_submissions").select("event_id").eq("faculty_id", profile.id),
  ]);

  if (proposalsResult.error || eventsResult.error) {
    throw new Error("Unable to load your faculty dashboard.");
  }

  const sent = reports.error ? null : new Set(reports.data.map((row) => row.event_id));
  return (
    <DashboardClient
      profile={{ fullName: profile.full_name }}
      proposals={proposalsResult.data ?? []}
      events={eventsResult.data.map((event) => ({ ...event, reportSent: sent?.has(event.id) }))}
    />
  );
}
