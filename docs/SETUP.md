# Local setup and deployment

## Requirements

- Node.js compatible with Next.js 16.4.6
- npm
- A Supabase project for Auth, PostgreSQL, Storage, and optional Cron email delivery
- Supabase CLI for migrations

## Install and run

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000/login`.

The app uses `.env.local`. Keep it out of source control. Required browser/server variables are:

```text
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-anon-key>
```

Optional development variables are:

```text
NEXT_PUBLIC_EVENTDESK_DEMO_LOGIN=true
EVENTDESK_DEMO_LOGIN_UNTIL=<ISO timestamp>
EVENTDESK_DEV_DEAN_ACCESS_UNTIL=<ISO timestamp>
NEXT_PUBLIC_APP_URL=https://<public-origin>
```

Demo and temporary dean preview settings only work in development and must not be enabled in production.

## Supabase setup

For a new project, apply every file in `supabase/migrations` in filename order. For an existing project, link the CLI to the intended project first:

```powershell
supabase login
supabase link --project-ref <project-ref>
supabase db push
```

Do not edit or rerun an already-applied migration. If a push reports that a column or table already exists, inspect migration history and the remote schema before repairing history or adding a new migration.

## Email configuration

Committee assignment emails use Supabase Cron and Brevo. Store these as Supabase Vault secrets, never in `.env.local` or client code:

- `BREVO_API_KEY`
- `DAYZMARK_FROM_EMAIL` (legacy name supported by the current SQL)
- `DAYZMARK_APP_URL`

The migration schedules `dayzmark-committee-assignments` every minute. The sender must be verified in Brevo.

The optional `scripts/send-committee-reminders.mjs` worker uses `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `EVENTDESK_APP_URL`, `RESEND_API_KEY`, and `EVENTDESK_REMINDER_FROM`. Run it with `node scripts/send-committee-reminders.mjs`. Use `--dry-run` to inspect eligible reminders without sending.

## Production build

```powershell
npm run build
npm start
```

The app is a dynamic Next.js server application. Hosting must provide the public environment variables and a server runtime for dynamic routes and server actions. The PDF route relies on the `pdfkit` tracing configuration in `next.config.ts`.
