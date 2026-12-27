# Account privacy and content reporting

Migration 058 adds account acknowledgement, report storage, takedown records, and service-role-only account export and deletion functions. Apply it after migration 057 in the target Supabase project. The routes require the Supabase service role key. Verify deletion and export on a disposable account in the deployed environment before launch.

Set `NEXT_PUBLIC_RIGHTS_CONTACT_EMAIL` to the verified public rights holder address. The contact page shows an unavailable state until a valid address is configured.

Settings provides JSON export and account deletion. Deletion requires the account password or a recent OAuth login, removes owned storage objects through the Storage API, and deletes the account and database records. Storage removal happens before database deletion, so a failed database step may require a retry. The export includes direct user records and selected related records. Review it against the deployed schema and any external processors.

Email signup requests an age or guardian permission acknowledgement and collects email and password. OAuth and existing accounts without an acknowledgement receive the same prompt after login. This is a self declaration. It does not independently verify parental permission.

Signed in users can report study sets, books, chapters, subjects, and content pages. Admins review reports at `/admin/reports`. Taking down a set makes it private, and taking down a book withdraws its database entry. Catalog and content routes also consult the takedown list. Existing downloaded copies and external copies cannot be recalled.

## Tracking review

The usage analytics hook and its ingestion endpoint are disabled. Sentry initialization is disabled for this launch. The app still uses functional cookies for language preference, Supabase sessions, and admin sessions. Embedded YouTube videos use the no-cookie domain, and third-party playback and hosting behavior need verification in the deployed environment. Review production response headers, network requests, and cookies in a real browser before claiming a cookie-free deployment. The app does not control infrastructure logs or third-party provider behavior.
