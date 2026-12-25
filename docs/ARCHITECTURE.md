# Application architecture

## Stack

- Next.js 16.4.6 App Router
- React 19 and TypeScript
- Tailwind CSS 4 through `@tailwindcss/turbopack`
- Supabase Auth, PostgreSQL, Row Level Security, and private Storage
- Zod for input validation
- PDFKit for request-letter PDF generation
- Brevo through a Supabase database function for committee assignment mail

## Route groups

`src/app/(auth)` contains public authentication pages. `src/app/(dashboard)` contains authenticated layouts and role workspaces. Parentheses are route groups and do not appear in URLs.

Important URLs:

| URL | Purpose |
| --- | --- |
| `/login` | Faculty or dean sign-in |
| `/faculty/dashboard` | Faculty overview |
| `/faculty/request` | New event request form |
| `/faculty/events` | Faculty event tracking and My Events |
| `/faculty/events/[id]` | Event detail and progress |
| `/faculty/events/[id]/letter` | Faculty letter generation and print |
| `/faculty/committees` | Faculty committee event list |
| `/faculty/committees/[eventId]/[committeeId]` | Main faculty committee workspace |
| `/faculty/co-faculty` | Co-faculty assignments and workspace |
| `/faculty/profile` | Main faculty profile |
| `/dean/dashboard` | Dean overview |
| `/dean/proposals` | Dean request queue |
| `/dean/proposals/[id]` | Dean request review |
| `/dean/reports` | Dean report browser |
| `/dean/profile` | Dean profile |
| `/admin` | Developer support console |

## Data flow

```text
browser -> Next server page/action -> Supabase server client -> Postgres/RLS or Storage
browser <- revalidated route/data <- Supabase response
```

Server pages load authenticated data and pass serializable values into UI components. Client components handle tabs, dialogs, uploads, live form state, and `useActionState`. Server actions and route handlers perform authenticated writes and revalidation.

The browser Supabase client is used for operations that need a live session, such as the profile password update. The server client reads and refreshes the Supabase session through cookies.

## Session and authorization

`src/proxy.ts` calls `updateSession` for non-static requests. `src/app/(dashboard)/layout.tsx` requires an authenticated Supabase claim. Sensitive server actions call `requireRole` or a more specific authorization helper. The login role selector is only a UI selection. The server uses the role stored in `public.profiles`.

Database RLS is the final data boundary. Hiding a component is not authorization.

## Shared UI

Important shared pieces are `ProfileWorkspace`, `WorkspaceTopBar`, `ProfileAvatar`, `ProfilePhotoSettings`, `ProfilePreferences`, `ReportProblem`, `SupportThread`, `RequestLetterWorkspace`, `RequestLetterPreview`, and the faculty committee workspace components. Brand colors, typography, print rules, animations, and design tokens live in `src/app/globals.css`.
