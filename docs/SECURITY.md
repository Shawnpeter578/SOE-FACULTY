# Security and operations notes

## Rules to preserve

1. Never trust a role, profile ID, event ID, committee ID, or permission sent by the browser.
2. Authenticate and authorize again inside every server action, route handler, or privileged RPC.
3. Keep Supabase service-role keys, Brevo keys, and Resend keys server-side or in Supabase Vault.
4. Keep Storage buckets private and issue signed URLs only after authorization.
5. Validate files by size, type, count, and ownership before inserting metadata.
6. Treat signed letters, VC evidence, signatures, and reports as sensitive records.
7. Do not log passwords, access tokens, private file paths, or API keys.
8. Do not enable demo login or temporary dean preview in production.

## Authentication boundaries

Supabase Auth owns credentials and sessions. `src/lib/supabase/server.ts` uses request cookies. `src/lib/supabase/proxy.ts` refreshes sessions at the request boundary. `requireAuthenticatedProfile` loads the role from the database, and `requireRole` rejects unauthorized roles.

## Upload boundaries

Proposal, committee, VC evidence, profile photo, and support screenshot validators are separate because each has different size, type, and ownership rules. Preserve cleanup behavior when a later database insert fails after an earlier upload succeeds.

## Email boundaries

Committee assignment delivery runs in the database through a scheduled function. Brevo secrets live in Supabase Vault. The optional reminder worker uses the service-role key and must run only as a trusted server-side job. Never put either key in a `NEXT_PUBLIC_` variable.

## Admin boundaries

`/admin` is a protected support console. It should not be granted to regular Faculty or Dean profiles. Admin replies are stored as support thread entries, and reporters can read only their own tickets.

## Safe change checklist

- Confirm the page is protected by the correct layout.
- Confirm the server action calls an authorization helper.
- Confirm the table or Storage object has an RLS policy.
- Confirm uploaded files are private and cleaned up on failure.
- Add or update a migration rather than editing applied history.
- Run lint, TypeScript, tests, and a production build.
- Test the change as each affected role and as an unauthorized role.
