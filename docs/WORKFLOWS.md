# Product workflows

## Login and role routing

1. A user submits email, password, and a requested role on `/login`.
2. The login action validates the fields and calls Supabase Auth.
3. It reads the user's role from `public.profiles`.
4. A matching Faculty, Dean, or Admin account is routed to its workspace. A mismatched role selection signs the user out and returns an error.
5. Faculty invitation links can carry a committee path. After sign-in, the user is sent to that committee.

## Faculty event request

1. Faculty opens `/faculty/request` from the sidebar, dashboard, or mobile action.
2. The form collects event identity, dates and times, department, venue, type, description, objectives, requirements, participants, budget, and optional attachments.
3. Start and end times calculate expected duration. Custom department, venue, and event type values are stored with their labels.
4. Drafts are device-local. Sending to the dean persists the proposal and attachments in Supabase.
5. The request appears in the faculty dashboard/My Events and the dean request queue.

## Dean review

1. The dean opens a request from the new-request queue or `/dean/proposals`.
2. The dean can approve, disapprove, or request changes.
3. Disapproval requires a reason. Approval and feedback are written to review history and reflected in the faculty workspace.
4. The dean's responsibility ends at the approval decision. Faculty owns the request-letter and later VC workflow.

## Faculty letter and VC decision

1. After dean approval, faculty opens the request-letter workspace.
2. Faculty edits the letter body, budget, requirements, and signatures, then generates and prints the letter.
3. Faculty records the VC decision from the faculty event workspace.
4. An accepted VC decision requires the VC-signed copy upload before the event can be locked.
5. A rejected VC decision requires a reason and closes the event after confirmation.
6. Once accepted and locked, the event becomes eligible for committee formation. Locked records and evidence are read-only where database policies require it.

## Committees and co-faculty

1. The main faculty event owner creates committees after VC approval and lock.
2. Each committee has a name, responsibilities, and a primary or second co-faculty coordinator.
3. The owner searches eligible faculty by name or email and assigns them.
4. The committee workspace has separate Chat and Files views. Messages and files stay scoped to that committee.
5. Assigned co-faculty see only committees assigned to them. They can post updates and upload supported committee files.
6. Assignment email rows are queued in `committee_assignment_emails`. Supabase Cron calls the Brevo function when Vault configuration is ready. The email link opens `/committee-reminders/<committee-id>` and resumes after sign-in.

## Reports

Committee uploads are associated with the event and committee. The faculty reports browser groups files by event and committee. Faculty can send the assembled report to the dean. The dean sees received reports in the dean reports area and opens authorized files through private routes.

## Support and admin

Faculty and dean users can submit support tickets from the help/report control and attach image screenshots. Admins use `/admin` to review tickets, change status, and reply. Reporters can read their own thread and receive replies. Screenshot access is private and policy-controlled.

## Profile settings

Faculty and dean profiles support personal details, profile photos, workplace details, drawn or uploaded e-signatures, and direct password changes. Password changes use the authenticated Supabase session and do not require a database table update. Existing signed records retain the signature captured at signing time.
