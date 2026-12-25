## Backend Architecture Update — After Five

### Overview

We are restructuring the Next.js application to establish a scalable foundation for backend development, authentication, and role-based access control (RBAC).

The application will use:

- **Next.js 16** — Full-stack application framework.
- **TypeScript** — Application development.
- **Supabase Auth** — Authentication and session management.
- **PostgreSQL (Supabase)** — Relational database.
- **Supabase Storage** — Event media and document storage.

### 1. Application Structure

The application will use Next.js App Router route groups to separate authentication and dashboard functionality.

- `(auth)` — Authentication-related pages.
- `(dashboard)` — Authenticated application pages.
- `components/` — Shared UI and reusable components.
- `lib/supabase/` — Supabase client and session infrastructure.
- `services/` — Backend business logic.
- `types/` — Shared TypeScript definitions.
- `proxy.ts` — Authentication session refresh entry point.

### 2. Role-Based Access Control

We will implement a two-level role system.

**Global roles**

- STUDENT
- FACULTY
- DEAN
- VC
- ADMIN

These roles represent a user's institutional identity and are assigned through authorized administrative processes.

**Event-specific assignments**

Responsibilities within individual events will be managed separately.

Examples include:

- Event Coordinator
- Faculty Coordinator
- Student Lead
- Committee Head
- Committee Member

A user can hold different event-specific responsibilities across multiple events without changing their global institutional role.

### 3. Authentication and Security

Authentication will be handled through Supabase Auth.

The backend will implement:

- Secure session management.
- Protected dashboard layouts.
- Role-based authorization.
- Server-side permission checks.
- PostgreSQL Row Level Security (RLS).
- Secure handling of environment variables.

Dashboard visibility alone will not be considered an authorization mechanism. Sensitive operations must independently validate user permissions.

### 4. Development Principles

- Keep frontend components separate from backend business logic.
- Use TypeScript throughout the application.
- Validate incoming data before processing.
- Keep authentication and authorization responsibilities separate.
- Never trust client-submitted roles or permissions.
- Keep event-specific assignments separate from global user roles.
- Maintain a modular architecture as new features are introduced.

### 5. Current Development Focus

**Milestone 1: Authentication and authorization foundation**

1. Supabase integration.
2. Login and logout.
3. Session management.
4. Protected dashboard routes.
5. User profiles.
6. Global role management.
7. Event-specific permissions.

Further modules will be developed on top of this foundation.

### Co-faculty invitations via Brevo Free

Deploy After Five at a public HTTPS address and run `supabase db push`. The migration installs the Supabase Cron job `dayzmark-committee-assignments`. It checks for new assignments every minute, including the second coordinator on a committee. Invitations do not require a Render job.

In Brevo, verify your sender and enable transactional email. [Generate an API key](https://help.brevo.com/hc/en-us/articles/209467485-Create-and-manage-your-API-keys) with permission to send transactional email. Add these three entries in the linked project's Supabase Vault under Secrets.

| Secret name | Value |
| --- | --- |
| `BREVO_API_KEY` | Brevo API key for sending transactional email |
| `DAYZMARK_FROM_EMAIL` | Bare verified sender email address |
| `DAYZMARK_APP_URL` | Public HTTPS origin of the deployed app, without a path |

Keep the key out of source control and client environment variables. With only the Supabase job running, assignments wait for all three settings and a confirmed recipient address. Removing a coordinator or archiving a committee cancels pending invitations. Provider failures retry after 15 minutes. Each message includes a link to `/committee-reminders/<committee-id>` that resumes after Faculty sign-in.

Run this read-only check as the database owner. Configuration checks the presence and format of settings. Confirm final delivery in Brevo's transactional logs.

```sql
select public.committee_brevo_ready() as configured,
  count(*) filter (where sent_at is null and cancelled_at is null) as pending,
  count(*) filter (where sent_at is not null) as provider_accepted
from public.committee_assignment_emails;
```

### Optional Resend worker for upload reminders

In Render, create or update a Node **Cron Job** from this repository. Use `npm ci` as the build command, `node scripts/send-committee-reminders.mjs` as the run command, and `*/5 * * * *` to check every five minutes. Update any existing worker to this version before enabling Brevo to prevent duplicate invitations.

Set these environment variables on the cron job:

- `NEXT_PUBLIC_SUPABASE_URL` for the existing Supabase project.
- `SUPABASE_SERVICE_ROLE_KEY` for that project's server-only service role key.
- `EVENTDESK_APP_URL` for the deployed app's HTTPS URL.
- `RESEND_API_KEY` and `EVENTDESK_REMINDER_FROM` for your verified Resend sender.

The worker skips assignments when Brevo is configured. Otherwise it also sends assignment emails via Resend. It checks for upload reminders 72 hours after the event ends in IST if the coordinator has never shared an attachment in the committee. When an older request has no end time, the job uses the end of the event’s final day.

To check eligibility without sending email or marking anything as sent, run `node scripts/send-committee-reminders.mjs --dry-run` with the two Supabase variables configured.

## Developer documentation

The maintained documentation set is in [`docs/`](./docs/README.md). Start with [`docs/SETUP.md`](./docs/SETUP.md), [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md), and [`docs/FILE-REFERENCE.md`](./docs/FILE-REFERENCE.md).
