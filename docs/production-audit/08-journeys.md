# Journey and friction review

This is a static journey review. Browser execution, email delivery, OAuth callbacks and physical-device behavior remain unverified. Run each scenario with a new account and a returning account in both languages.

| Journey | Code evidence and friction | Acceptance test |
|---|---|---|
| Landing to first practice | [Landing](../../app/landing/page.tsx#L1), [library](../../app/library/page.tsx#L1). Many destinations can obscure the first useful action. | Offer a sample set and one clear start action. Measure time to first answered question and abandonment. |
| Register | [Register:30](../../app/%28auth%29/register/page.tsx#L30) tracks consent, [line 65](../../app/%28auth%29/register/page.tsx#L65) submits signup and line 78 handles missing session. Email confirmation can interrupt progress. | Count fields and test invalid email, duplicate account, expired link, resend, OAuth and return to the intended set. |
| Onboarding | [Consent API](../../app/api/account/consent/route.ts#L13) records acknowledgement. [Status board:83](../STATUS_BOARD.md#L83) describes zero onboarding. | Offer optional goal, exam date and time budget after the first practice. Resume without forcing a long form. Verify age handling separately. |
| Create set | [Artisan](../../app/artisan/page.tsx#L44) exposes queue state and [status board:78](../STATUS_BOARD.md#L78) lists text and photo actions. Generation depends on a daemon. | Test manual entry, paste, image and PDF with bad formats, large files, network loss and failed processing. Show progress, retry and draft recovery. |
| Study and quiz | [Study sets](../../app/study-sets/page.tsx#L19), [daily quiz](../../app/daily-quiz/page.tsx#L1), [today](../../app/today/page.tsx#L79). Multiple review surfaces can cause uncertainty about where to resume. | Complete a session, refresh, switch devices and verify the same due dates. Explain ratings and provide accessible feedback. |
| Games and lobbies | [Game frame](../../components/games/GameFrame.tsx#L89), [lobbies](../../app/api/lobbies/route.ts#L12). The status board records live verification pending. | Test two accounts, join/leave, expiry, blocked messages and reconnect. Offer a non-game path to every learning task. |
| Progress and profile | [Profile](../../app/profile/page.tsx#L1), [statistics](../../app/statistics/page.tsx#L1). Economy and learning progress can compete for attention. | Show due work and learning progress first. Verify empty states and cross-device consistency. |
| Settings and logout | [Settings](../../app/settings/page.tsx#L1), [logout](../../app/logout/page.tsx#L1), [delete](../../app/api/account/delete/route.ts#L5). | Test language persistence, keyboard access, export, reauthentication, deletion and cache cleanup after logout. |
| Recovery | [Reset page](../../app/%28auth%29/reset-password/page.tsx#L1) only requests an email. [Reset helper:80](../../lib/supabase/auth.ts#L80) redirects to `/reset-password`, while [the confirmation page](../../app/%28auth%29/reset-password/confirm/page.tsx#L45) updates the password. [Middleware:89](../../middleware.ts#L89) treats all reset paths as auth pages and redirects existing sessions away at line 107. | P0 for account recovery. Route the recovery session to the confirmation form and exempt that flow from the signed-in redirect. Verify expired and reused links, generic responses for unknown emails, successful password update and existing sessions. |

## Device and failure checklist

- Test 320px width, zoom, touch targets, orientation, slow 4G, offline and reconnect on iOS Safari and Android Chrome.
- Run keyboard and screen-reader tests on all primary actions. Check focus restoration after dialogs and accessible error messages.
- Exercise missing data, 401, 403, 429, 500, timeouts and expired sessions. Preserve drafts where safe and provide a clear recovery action.
- Check locale switching in validation, server errors, emails and dates. [Middleware:34](../../middleware.ts#L34) currently returns a Dutch rate-limit message.
- Record screenshots, browser versions, test account roles, pass/fail and issue links. A route existing in the inventory does not prove a successful journey.
