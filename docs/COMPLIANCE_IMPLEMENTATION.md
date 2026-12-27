# Account privacy and content reporting

Migration 058 adds account acknowledgement, report storage, takedown records, and service-role-only account export and deletion functions. Apply it after migration 057 in the target Supabase project. The routes require the Supabase service role key. Verify deletion and export on a disposable account in the deployed environment before launch.

Set `NEXT_PUBLIC_RIGHTS_CONTACT_EMAIL` to the verified public rights holder address. The contact page shows an unavailable state until a valid address is configured.

Settings provides JSON export and account deletion. Deletion requires the account password or a recent OAuth login, removes owned storage objects through the Storage API, and deletes the account and database records. Storage removal happens before database deletion, so a failed database step may require a retry. The export includes direct user records and selected related records. Review it against the deployed schema and any external processors.

Email signup requests an age or guardian permission acknowledgement and collects email and password. OAuth and existing accounts without an acknowledgement receive the same prompt after login. This is a self declaration. It does not independently verify parental permission.

Signed in users can report study sets, books, chapters, subjects, and content pages. Admins review reports at `/admin/reports`. Taking down a set makes it private, and taking down a book withdraws its database entry. Catalog and content routes also consult the takedown list. Existing downloaded copies and external copies cannot be recalled.

## Tracking review

The usage analytics hook and its ingestion endpoint are disabled. Sentry initialization is disabled for this launch. The app still uses functional cookies for language preference, Supabase sessions, and admin sessions. Embedded YouTube videos use the no-cookie domain, and third-party playback and hosting behavior need verification in the deployed environment. Review production response headers, network requests, and cookies in a real browser before claiming a cookie-free deployment. The app does not control infrastructure logs or third-party provider behavior.

## Static tracking audit (code-level, pre-production)

Performed by grep audit of `app/`, `lib/`, `components/`, `middleware.ts`, `public/games/`:

- **`document.cookie` writes: none.** No client code sets cookies directly.
- **Server-set cookies:** only Supabase auth session cookies (`sb-*-auth-token` chunks), written by `middleware.ts` session refresh and `lib/supabase/server.ts` — **strictly necessary**, exempt from consent under ePrivacy/GDPR.
- **Admin session cookie** (`ADMIN_SESSION_COOKIE` in `app/api/analytics/dashboard/route.ts`) — strictly necessary for admin access.
- **`aether_language`:** read server-side via `cookies().get()` in `lib/i18n-server.ts` but **never set anywhere** — locale actually lives in `localStorage` (`app/settings/page.tsx`). Dead read; harmless, candidate for removal.
- **Third-party trackers: none found.** No Google Analytics/GTM, Meta Pixel, Hotjar, Segment, Mixpanel, Intercom scripts or network calls in app code or game HTML.
- **Stripe.js: not loaded client-side** — billing uses server-side redirect/checkout, so no Stripe cookies on pages.
- **localStorage usage:** all first-party functional storage (study drafts, FSRS cache, bookmarks, UI prefs, offline PWA queue, `aether-pending-card-image` handoff). No cross-site tracking identifiers.
- **`analytics_events`:** cookieless anonymous-ID ingestion (already disabled per tracking review above).

**Conclusion:** the zero-non-essential-cookies claim holds at code level. Remaining verification is production-only: confirm response headers/network in a real browser on the deployed domain (Vercel/ Supabase may add their own infra cookies outside app control).
