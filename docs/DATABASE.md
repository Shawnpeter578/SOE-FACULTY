# Database and storage reference

## Migration order

Apply migrations in filename order. The prefix is the migration sequence and is not a date to edit.

| Migration group | Adds |
| --- | --- |
| `202611050001` to `202611050004` | Profiles, proposal/event foundation, event documents, hardened permissions |
| `202611190001` to `202611190005` | Complete event requests, faculty profiles, approval journey, dean letters, VC decisions |
| `202611210001` to `202611210008` | Faculty letter generation, dean approval behavior, editable letters, signatures, coordinators, VC records, committees |
| `202611220001` to `202611220008` | Committee workspaces, report submissions, committee management, custom event types, reminders, assignment emails, drawn signatures, profile photos |
| `202612170001` to `202612170002` | Support tickets and private screenshot uploads |
| `202612190001` to `202612190003` | Brevo committee mail, After Five email branding, support replies |

Run `supabase migration list` before troubleshooting a push. Never modify an applied migration in place. Create a new migration for a schema change.

## Core tables

- `profiles`: Auth-linked identity and global `app_role` values (`STUDENT`, `FACULTY`, `DEAN`, `VC`, `ADMIN`).
- `faculty_profile_details`: Faculty employee ID and editable workplace details.
- `event_proposals`: Request fields, status, owner, letter fields, and approval state.
- `events`: Official event records created or updated through approval functions.
- `proposal_reviews`: Dean review history, decisions, feedback, and reasons.
- `event_documents`: Event-level documents and locked evidence metadata.
- `profile_preferences`: Campus, office hours, bio, and saved drawn e-signature data.
- `event_coordinators`: Event-level coordinator assignments and progress.
- `event_committees`: Committee identity, responsibilities, owner, and coordinator assignments.
- `event_committee_updates`: Committee messages, update metadata, and file references.
- `event_report_submissions`: Reports sent from faculty to dean.
- `committee_assignment_emails`: Queued, sent, cancelled, and retry state for coordinator invitations.
- `support_tickets`: User-submitted complaints and issue reports.
- `support_screenshots`: Private screenshot metadata linked to support tickets.
- `support_replies`: Admin and reporter conversation entries.

## Storage buckets

The migrations create private buckets for proposal attachments, event documents, committee files, profile photos, and support screenshots. Access is granted through Storage RLS policies and private signed URLs. Do not make these buckets public to simplify a UI link.

## Important functions

The app calls Postgres functions for approval transitions, request-letter updates, VC decisions, committee listing and assignment, committee updates, report submission, support ticket submission, support replies, and committee email delivery. Their `revoke` and `grant execute` statements are part of the security model.

## Passwords

Passwords are owned by Supabase Auth. The profile panel calls `supabase.auth.updateUser({ password })`. No password is stored in `public.profiles`, and no migration is required when a user changes a password.

## RLS expectations

- Faculty reads and changes only their own requests and assignments.
- Dean reads and reviews requests within the dean workflow.
- VC accesses only evidence and records sent for VC decision.
- Committee members read their committee and upload only where their assignment permits.
- Admins operate support tickets through admin policies and RPCs.

When adding a query, add or verify its RLS policy and server-side role check together.
