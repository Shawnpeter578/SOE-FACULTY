export const recentNotificationCount = 5;

export type FacultyNotification = {
  id: string;
  proposalId: string;
  href?: string;
  title: string;
  message: string;
  note: string | null;
  at: string;
  tone: "positive" | "attention" | "neutral";
};

export type FacultyNotificationFeed = { facultyId: string; items: FacultyNotification[]; version: string };

export type TeamUpdate = {
  id: string; committee_id: string; submitted_by: string | null; submitted_by_name: string;
  details: string; file_name: string | null; created_at: string;
};

export function coFacultyItems(
  facultyId: string,
  committees: { id: string; name: string; event_title: string }[],
  updates: TeamUpdate[],
): FacultyNotification[] {
  const assigned = new Map(committees.map((team) => [team.id, team]));
  return updates.flatMap((update) => {
    const team = assigned.get(update.committee_id);
    if (!team || update.submitted_by === facultyId) return [];
    return [{
      id: `co-update:${update.id}`, proposalId: "",
      href: `/faculty/co-faculty/committees/${team.id}${update.file_name ? "?view=files" : ""}`,
      title: team.event_title,
      message: `${update.submitted_by_name} ${update.file_name ? "shared a file" : "posted an update"} in ${team.name}`,
      note: update.file_name || update.details.slice(0, 160),
      at: update.created_at, tone: update.file_name ? "positive" : "neutral",
    }];
  });
}

export type DeanReview = {
  id: string;
  proposal_id: string;
  action: string;
  note: string | null;
  created_at: string;
  proposal: { title: string };
};

export type ViceChancellorDecision = {
  id: string;
  proposal_id: string;
  title: string;
  vc_decision: "APPROVED" | "REJECTED" | null;
  vc_note: string | null;
  vc_decided_at: string;
};

export type ApprovalDocument = { id: string; proposal_id: string; title: string; vc_document_uploaded_at: string };
export type PrintedLetter = { id: string; proposal_id: string; title: string; letter_printed_at: string };
export type CommitteeUpload = {
  id: string; event_id: string; committee_id: string; proposal_id: string;
  event_title: string; committee_name: string; submitted_by_name: string; file_name: string; created_at: string;
};

const deanUpdates: Record<string, Pick<FacultyNotification, "message" | "tone">> = {
  UNDER_REVIEW: { message: "The Dean started reviewing your request", tone: "neutral" },
  CHANGES_REQUESTED: { message: "The Dean requested changes", tone: "attention" },
  REJECTED: { message: "The Dean declined your request", tone: "attention" },
  APPROVED_BY_DEAN: { message: "The Dean approved your request", tone: "positive" },
};

export function getNotificationItems(reviews: DeanReview[], letters: PrintedLetter[], decisions: ViceChancellorDecision[], documents: ApprovalDocument[], uploads: CommitteeUpload[] = []) {
  const items: FacultyNotification[] = reviews.map((review) => ({
    id: `dean:${review.id}`,
    proposalId: review.proposal_id,
    title: review.proposal.title,
    note: review.note,
    at: review.created_at,
    ...(deanUpdates[review.action] ?? { message: "The Dean updated your request", tone: "neutral" }),
  }));
  for (const letter of letters) {
    items.push({
      id: `printed:${letter.id}`,
      proposalId: letter.proposal_id,
      title: letter.title,
      message: "Your request letter was printed for VC review",
      note: null,
      at: letter.letter_printed_at,
      tone: "neutral",
    });
  }
  for (const decision of decisions) {
    if (!decision.vc_decision) continue;
    const approved = decision.vc_decision === "APPROVED";
    items.push({
      id: `vc:${decision.id}`,
      proposalId: decision.proposal_id,
      title: decision.title,
      message: approved ? "The Vice-Chancellor approved your request" : "The Vice-Chancellor declined your request",
      note: decision.vc_note,
      at: decision.vc_decided_at,
      tone: approved ? "positive" : "attention",
    });
  }
  for (const document of documents) {
    items.push({
      id: `document:${document.id}`,
      proposalId: document.proposal_id,
      title: document.title,
      message: "Your signed VC approval is available",
      note: null,
      at: document.vc_document_uploaded_at,
      tone: "positive",
    });
  }
  for (const upload of uploads) {
    items.push({
      id: `committee-upload:${upload.id}`,
      proposalId: upload.proposal_id,
      href: `/faculty/committees/${upload.event_id}/${upload.committee_id}?view=files`,
      title: upload.event_title,
      message: `${upload.submitted_by_name} shared a file in ${upload.committee_name}`,
      note: upload.file_name,
      at: upload.created_at,
      tone: "positive",
    });
  }
  return items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id));
}
