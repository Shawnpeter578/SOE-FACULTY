import type { FacultyRequest } from "./queries";

const month = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

export function eventState(request: FacultyRequest, today: string) {
  const status = request.event?.status ?? request.status;
  switch (status) {
    case "DRAFT": return "Draft";
    case "REJECTED":
    case "REJECTED_BY_VC": return "Rejected";
    case "CHANGES_REQUESTED": return "Needs changes";
    case "APPROVED_BY_DEAN":
    case "AWAITING_VC_DOCUMENT": return "Awaiting VC";
    case "OFFICIALLY_APPROVED":
      if (request.end_date < today) return "Past";
      return request.start_date <= today ? "Ongoing" : "Approved";
    default: return "Awaiting approval";
  }
}

export function schedule(requests: FacultyRequest[], today: string, query: string, descending: boolean) {
  const term = query.trim().toLowerCase();
  const rows = requests
    .filter(({ title, venue }) => !term || [title, venue].some(value => value.toLowerCase().includes(term)))
    .map(request => ({ ...request, state: eventState(request, today) }))
    .sort((a, b) => a.start_date.localeCompare(b.start_date) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  const next = rows.find(row => row.state === "Approved");
  if (descending) rows.reverse();
  const tabs = {
    upcoming: rows.filter(row => row.end_date >= today && row.state !== "Rejected" && row.state !== "Draft"),
    approved: rows.filter(row => row.state === "Approved" || row.state === "Ongoing"),
    progress: rows.filter(row => row.state === "Awaiting approval" || row.state === "Awaiting VC"),
    past: rows.filter(row => row.end_date < today && row.state !== "Rejected" && row.state !== "Draft"),
    closed: rows.filter(row => row.state === "Rejected"),
    drafts: rows.filter(row => row.state === "Draft"),
    changes: rows.filter(row => row.state === "Needs changes"),
    ongoing: rows.filter(row => row.state === "Ongoing"),
    all: rows,
  };
  return { tabs, next };
}

export function dateGroup(start: string, today: string) {
  const current = new Date(today);
  const monday = new Date(current);
  monday.setUTCDate(current.getUTCDate() - (current.getUTCDay() + 6) % 7);
  const date = new Date(start);
  if (+date >= +monday && +date < +monday + 7 * 86400000) return "This week";
  if (start.slice(0, 7) === today.slice(0, 7)) return start < today ? "Earlier this month" : "Later this month";
  return month.format(date);
}
