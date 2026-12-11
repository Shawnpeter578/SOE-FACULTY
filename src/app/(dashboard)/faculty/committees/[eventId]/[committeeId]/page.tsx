import FacultyEventWorkspace from "../../faculty-event-workspace";

export default async function FacultyCommitteePage({ params, searchParams }: PageProps<"/faculty/committees/[eventId]/[committeeId]">) {
  const [{ eventId, committeeId }, filters] = await Promise.all([params, searchParams]);
  return <FacultyEventWorkspace eventId={eventId} committeeId={committeeId} searchParams={filters} />;
}
