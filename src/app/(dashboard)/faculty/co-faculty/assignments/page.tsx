import { createClient } from "@/lib/supabase/server";
import { loadCoordinatorAssignments } from "@/lib/event-coordinators-server";
import { getFacultyProfile } from "../../session";
import CoFacultyWorkspace from "../workspace";

export default async function CoFacultyAssignmentsPage() {
  await getFacultyProfile();
  const result = await loadCoordinatorAssignments(await createClient());
  return <CoFacultyWorkspace {...result} />;
}
