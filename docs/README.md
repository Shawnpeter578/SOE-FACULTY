# After Five developer documentation

This folder documents the current After Five codebase for local development, feature work, database operations, and troubleshooting.

## Start here

1. [SETUP.md](./SETUP.md) for local setup and deployment.
2. [ARCHITECTURE.md](./ARCHITECTURE.md) for the Next.js and Supabase design.
3. [WORKFLOWS.md](./WORKFLOWS.md) for faculty, dean, co-faculty, committee, letter, report, and support flows.
4. [DATABASE.md](./DATABASE.md) before changing migrations or running `supabase db push`.
5. [FILE-REFERENCE.md](./FILE-REFERENCE.md) to find the source file for a feature.
6. [SECURITY.md](./SECURITY.md) before changing permissions, storage, email, or admin code.

## Product vocabulary

- **After Five** is the application brand.
- **Faculty** creates and owns event requests.
- **Dean** reviews and approves or rejects event requests.
- **VC decision** is recorded in the faculty event workspace after the request-letter stage.
- **Co-faculty** is a faculty member assigned to a committee for one event. It is an event assignment, not a new global role.
- **Committee** is an event-specific workspace for messages and files.
- **Admin** is the support operator at `/admin`.

## Verification commands

```powershell
npm run lint
npx tsc --noEmit
npm test
npm run build
```

Update the relevant document when a route, migration, environment variable, permission rule, or workflow changes.
