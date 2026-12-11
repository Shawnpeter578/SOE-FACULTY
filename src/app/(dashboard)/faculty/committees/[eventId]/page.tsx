import FacultyEventWorkspace from "../faculty-event-workspace";

export default async function EventCommitteesPage({ params, searchParams }: PageProps<"/faculty/committees/[eventId]">) {
  const [{ eventId }, filters] = await Promise.all([params, searchParams]);
  return <FacultyEventWorkspace eventId={eventId} searchParams={filters} />;
}
