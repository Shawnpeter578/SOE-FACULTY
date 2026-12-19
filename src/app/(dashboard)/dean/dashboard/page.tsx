import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getDeanAccount, getDeanProfile } from "../account";
import { getDeanRecentActivity } from "../recent-activity";
import DeanDashboard, { type DashboardItem } from "./dashboard-client";

type QueueRow = Pick<DashboardItem, "id" | "title" | "venue" | "status"> & {
  start_date: string;
  author: { full_name: string } | null;
};

export default async function DeanDashboardPage({ searchParams }: PageProps<"/dean/dashboard">) {
  await getDeanProfile();
  if ((await searchParams).panel === "reports") redirect("/dean/reports");
  const supabase = await createClient();

  const [proposalResult, eventResult, activities, dean] = await Promise.all([
    supabase
      .from("event_proposals")
      .select("id, title, venue, start_date, status, updated_at, author:profiles!event_proposals_created_by_fkey(full_name)")
      .neq("status", "DRAFT")
      .order("updated_at", { ascending: false }).order("id")
      .overrideTypes<(QueueRow & { updated_at: string })[], { merge: false }>(),
    supabase
      .from("events")
      .select("id, proposal_id, title, venue, start_date, status, created_at, author:profiles!events_created_by_fkey(full_name)")
      .order("start_date", { ascending: true }).order("id")
      .overrideTypes<(QueueRow & { proposal_id: string; created_at: string })[], { merge: false }>(),
    getDeanRecentActivity(),
    getDeanAccount(),
  ]);

  if (proposalResult.error || eventResult.error) {
    throw new Error("Unable to load the dean dashboard.");
  }

  const proposals = proposalResult.data ?? [];
  const events = eventResult.data ?? [];
  const proposalRows: DashboardItem[] = proposals.map((proposal) => ({
    id: proposal.id,
    title: proposal.title,
    venue: proposal.venue,
    startDate: proposal.start_date,
    status: proposal.status,
    kind: "proposal",
    href: `/dean/proposals/${proposal.id}`,
    person: proposal.author?.full_name ?? "Faculty member",
    updatedAt: proposal.updated_at,
  }));
  const eventRows: DashboardItem[] = events.map((event) => ({
    id: event.id,
    title: event.title,
    venue: event.venue,
    startDate: event.start_date,
    status: event.status,
    kind: "event",
    href: `/dean/proposals/${event.proposal_id}`,
    person: event.author?.full_name ?? "Faculty member",
    updatedAt: event.created_at,
  }));

  return (
    <DeanDashboard
      deanId={dean.id}
      deanName={dean.details.fullName}
      proposals={proposalRows}
      events={eventRows}
      activities={activities}
    />
  );
}
