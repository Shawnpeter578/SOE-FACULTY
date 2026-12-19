import type { EventListRequest } from "@/components/event-requests-list";
import FilteredRequests from "@/components/filtered-requests";
import { createClient } from "@/lib/supabase/server";
import { getDeanProfile } from "../account";

type DeanRequestRow = Omit<EventListRequest, "submittedBy"> & { author: { full_name: string } | null };

export default async function DeanProposalsPage() {
  await getDeanProfile();
  const supabase = await createClient();
  const rows: DeanRequestRow[] = [];
  const batchSize = 250;
  let lastId: string | undefined;

  while (true) {
    const query = supabase.from("event_proposals")
      .select("id,title,venue,start_date,end_date,status,review_note,created_at,estimated_budget,event:events(status),author:profiles!event_proposals_created_by_fkey(full_name)")
      .neq("status", "DRAFT")
      .order("id")
      .limit(batchSize);
    const { data, error } = await (lastId ? query.gt("id", lastId) : query)
      .overrideTypes<DeanRequestRow[], { merge: false }>();

    if (error) throw new Error("Unable to load event requests.");
    rows.push(...data);
    if (data.length < batchSize) break;
    lastId = data[data.length - 1].id;
  }

  const requests = rows.map(({ author, ...row }) => ({ ...row, submittedBy: author?.full_name ?? "Faculty member" }));

  return <FilteredRequests requests={requests} workspace="dean" />;
}
