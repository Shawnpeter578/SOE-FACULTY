export const stages = ["Dean", "VC document", "Committees", "Event", "Reports"];

type TrackingEvent = {
  status: string;
  startDate: string;
  endDate: string;
  note?: string | null;
  canRecordDecision?: boolean;
  reportSent?: boolean;
};

export function eventProgress(event: TrackingEvent, today: string) {
  const note = event.note?.trim();
  switch (event.status) {
    case "REJECTED":
      return { step: 1, stopped: true, message: note ? `Dean declined: ${note}` : "The Dean declined this request." };
    case "REJECTED_BY_VC":
      return { step: 2, stopped: true, message: note ? `VC declined: ${note}` : "The VC declined this request." };
    case "CHANGES_REQUESTED":
      return { step: 1, message: note || "The Dean requested changes." };
    case "DRAFT":
      return { step: 1, message: "Draft saved. Submit your request for review." };
    case "APPROVED_BY_DEAN":
    case "AWAITING_VC_DOCUMENT":
      return { step: 2, message: event.canRecordDecision ? "Waiting for the VC decision." : "Prepare the request letter for VC approval." };
    case "OFFICIALLY_APPROVED":
      if (today < event.startDate) return { step: 3, message: "Organize your committees before the event." };
      if (today <= event.endDate) return { step: 4, message: "Event in progress." };
      if (event.reportSent) return { step: 5, complete: true, message: "Report sent to the Dean." };
      return { step: 5, message: event.reportSent === false ? "Submit your event report to the Dean." : "Check the submission status in Reports." };
    default:
      return { step: 1, message: "Waiting for Dean’s approval." };
  }
}
