# File reference

This is a practical map of the repository. Files are grouped by responsibility so a feature can be traced from route to UI, action, library, and database.

## Root and tooling

| File | Purpose |
| --- | --- |
| `AGENTS.md` | Repository-specific Next.js instructions. |
| `package.json` | Scripts and dependencies. |
| `package-lock.json` | Locked npm dependency graph. |
| `next.config.ts` | Next.js, Turbopack, server action size, and PDFKit tracing configuration. |
| `eslint.config.mjs` | ESLint configuration. |
| `README.md` | High-level architecture and deployment notes. |
| `scripts/send-committee-reminders.mjs` | Optional trusted worker for 72-hour committee upload reminders. |

## App shell and shared components

| Path | Purpose |
| --- | --- |
| `src/app/layout.tsx` | Root metadata, fonts, and global body shell. |
| `src/app/globals.css` | Tailwind import, brand tokens, animations, and print styles. |
| `src/app/page.tsx` | Root redirect into login. |
| `src/proxy.ts` | Supabase session refresh proxy. |
| `src/components/after-five.tsx` | Light and dark After Five logo mark and wordmark. |
| `src/components/workspace-top-bar.tsx` | Shared workspace header, search, profile link, notifications, and logout. |
| `src/components/profile-avatar.tsx` | Profile photo context/provider and avatar rendering. |
| `src/components/profile-workspace.tsx` | Shared faculty and dean profile layout. |
| `src/components/profile-preferences.tsx` | Workplace, e-signature, and password settings. |
| `src/components/profile-photo-settings.tsx` | Profile photo upload and removal controls. |
| `src/components/profile-form-controls.tsx` | Shared profile field/button classes and messages. |
| `src/components/report-problem.tsx` | Support ticket dialog and screenshot submission UI. |
| `src/components/support-thread.tsx` | Support conversation and reply UI. |
| `src/components/request-letter-preview.tsx` | Editable request-letter preview and signature controls. |
| `src/components/request-letter-workspace.tsx` | Letter generation and print workflow shell. |
| `src/components/request-letter-steps.tsx` | Letter, print, and VC workflow step indicator. |
| `src/components/event-requests-list.tsx` | Request list and filters used by dashboard areas. |
| `src/components/filtered-requests.tsx` | Client-side request filtering and search. |
| `src/components/dashboard-overview.tsx` | Shared dashboard overview presentation. |
| `src/components/metric-card.tsx` | Dashboard metric card. |
| `src/components/notification-state.ts` | Notification state helpers. |
| `src/components/route-refresh.tsx` | Client route refresh helper. |
| `src/components/logout-button.tsx` | Logout control. |
| `src/components/approval-controls.tsx` | Generic approval controls. |
| `src/components/expandable-textarea.tsx` | Expandable long-form event input. |
| `src/components/report-browser.tsx` | Drive-style report file browser. |
| `src/components/signature-mark.tsx` | Renders saved signature marks. |
| `src/components/proposal-details.tsx` | Request proposal detail presentation. |

## Authentication and dashboard routes

| Path | Purpose |
| --- | --- |
| `src/app/(auth)/login/page.tsx` | Primary login page. |
| `src/app/(auth)/login/login-form.tsx` | Alternate/demo login form implementation. |
| `src/app/(auth)/login/actions.ts` | Login validation, Supabase sign-in, and role routing. |
| `src/app/(auth)/access-denied/page.tsx` | Unauthorized access screen. |
| `src/app/(dashboard)/layout.tsx` | Authenticated dashboard shell and profile-photo provider. |
| `src/app/(dashboard)/approval-actions.ts` | Shared approval mutation entry points. |
| `src/app/(dashboard)/profile-preferences-actions.ts` | Workplace and signature server actions. |
| `src/app/(dashboard)/profile-photo-actions.ts` | Profile photo upload/removal actions. |
| `src/app/(dashboard)/request-letter-actions.ts` | Request-letter actions shared by letter stages. |
| `src/app/(dashboard)/support-actions.ts` | Support ticket and screenshot actions. |
| `src/app/(dashboard)/workspace-loading.tsx` | Shared loading state. |

## Faculty routes

| Path | Purpose |
| --- | --- |
| `faculty/layout.tsx` | Faculty workspace shell and navigation. |
| `faculty/session.ts` | Faculty account/profile loading. |
| `faculty/dashboard/*` | Faculty dashboard page, interactions, and tracking calculations. |
| `faculty/events/page.tsx` | My Events page. |
| `faculty/events/my-events.tsx` | My Events UI and filtering. |
| `faculty/events/queries.ts` | Faculty request queries. |
| `faculty/events/event-status.ts` | Status labels and styles. |
| `faculty/events/[id]/*` | Faculty event detail, edit, decision, letter, and PDF routes. |
| `faculty/events/new/*` | New request page, form, and action. |
| `faculty/request/*` | Request entry page and form. |
| `faculty/profile/*` | Faculty profile page, details form, actions, and fields. |
| `faculty/committees/*` | Main faculty committee list, event workspace, detail UI, chat, forms, and actions. |
| `faculty/co-faculty/*` | Co-faculty dashboard, assignments, committee view, profile, and workspace. |
| `faculty/reports/*` | Faculty report browser and send action/UI. |
| `faculty/notifications/*` | Faculty notification route and item helpers. |
| `faculty/components/*` | Faculty app layout, notifications, and workspace styles. |
| `faculty/committee-files/[id]/route.ts` | Authorized committee file download route. |

## Dean and admin routes

| Path | Purpose |
| --- | --- |
| `dean/layout.tsx` | Dean workspace shell and protection. |
| `dean/workspace.tsx` | Dean layout composition. |
| `dean/account.ts` | Dean account and profile detail loading. |
| `dean/dashboard/*` | Dean dashboard, client interactions, and loading state. |
| `dean/proposals/*` | Dean request queue, review page, actions, decision page, and signed-letter route. |
| `dean/reports/*` | Dean report browser and private file route. |
| `dean/activity*` | Dean activity route, refresh behavior, and activity key. |
| `dean/notifications.tsx` | Dean notification UI. |
| `dean/profile/*` | Dean profile page and save action. |
| `admin/page.tsx` | Admin login and support console page. |
| `admin/controls.tsx` | Admin ticket controls and replies. |
| `admin/screenshots/[id]/[position]/route.ts` | Authorized support screenshot endpoint. |

## Libraries and services

| Path | Purpose |
| --- | --- |
| `src/lib/auth/guard.ts` | Authenticated profile lookup and role checks. |
| `src/lib/auth/logout.ts` | Logout server action. |
| `src/lib/auth/dev-demo.ts` | Development-only demo account helpers. |
| `src/lib/supabase/client.ts` | Browser Supabase client. |
| `src/lib/supabase/server.ts` | Cookie-aware server Supabase client. |
| `src/lib/supabase/proxy.ts` | Supabase session refresh implementation. |
| `src/lib/supabase/proposal-attachments.ts` | Proposal attachment storage helpers. |
| `src/lib/event-approval.ts` | Approval state helpers. |
| `src/lib/event-committees.ts` | Committee types and client-safe helpers. |
| `src/lib/event-committees-server.ts` | Server-side committee queries and authorization. |
| `src/lib/event-coordinators.ts` | Coordinator types and helpers. |
| `src/lib/event-coordinators-server.ts` | Server-side coordinator operations. |
| `src/lib/event-reports.ts` | Report query and model helpers. |
| `src/lib/profile-initials.ts` | Server-safe initials calculation. |
| `src/lib/profile-photo.ts` | Profile photo bucket, path, and validation helpers. |
| `src/lib/profile-preferences.ts` | Workplace preference fields and types. |
| `src/lib/profile-preferences-server.ts` | Profile preference reads. |
| `src/lib/profile-signature.ts` | Saved signature serialization and validation. |
| `src/lib/signature-photo.ts` | Converts signature photos into reusable marks. |
| `src/lib/request-letter.ts` | Letter data and workflow helpers. |
| `src/lib/request-letter-server.ts` | Server-side letter queries and actions. |
| `src/lib/request-letter-pdf.ts` | PDF rendering. |
| `src/lib/support-screenshots.ts` | Screenshot validation and storage helpers. |
| `src/lib/university.ts` | Institution display name. |
| `src/lib/validation/*` | Validation for images, proposal attachments, committee files, event proposals, and VC evidence. |
| `src/services/auth.services.ts` | Auth service abstraction. |

## Database and tests

| Path | Purpose |
| --- | --- |
| `supabase/config.toml` | Local Supabase CLI configuration. |
| `supabase/migrations/*.sql` | Ordered schema, RLS, storage, RPC, trigger, and Cron changes. |
| `supabase/README.md` | Supabase setup and manual workflow notes. |
| `tests/event-requests.test.mjs` | Regression suite for requests, approval, letters, committees, files, reports, notifications, support, and signatures. |
