"use client";

import { useSearchParams } from "next/navigation";
import EventRequestsList, { type EventListRequest } from "@/components/event-requests-list";

export default function FilteredRequests({ requests, workspace }: { requests: EventListRequest[]; workspace: "faculty" | "dean" }) {
  const params = useSearchParams();
  function filter(url: string) {
    if (url !== window.location.pathname + window.location.search) {
      window.history.pushState(null, "", url);
    }
  }
  return <EventRequestsList requests={requests} searchParams={Object.fromEntries(params)} workspace={workspace} onFilter={filter} />;
}
