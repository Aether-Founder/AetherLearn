# Next Phase Plan — Open Items & Decisions (PLANNING, nothing built yet)

> Living doc. Organized by element. `[?]` = question answered inline.
> Cross-ref: `STATUS_BOARD.md` (live checklist), `UX_BLUEPRINT.md`, `PRICING_AND_LAUNCH.md`.

---

## A. Remaining infrastructure & security

- [ ] **iOS Safari test** — manual, on a real device. Suspect area: service worker / homepage tree (partial fix shipped in `b0f9f8d`, unverified).
- [ ] **Drop dead tables post-beta** — `decks`, `cards`, `spaced_repetition_items` documented in `docs/LEGACY_TABLES.md`; drop only after beta data verified.
- [ ] Manual env/dashboard: migrations 051–056, Upstash vars, Stripe vars+webhook, `ARTISAN_WEBHOOK_SECRET`, SMTP, OAuth callback, `NEXT_PUBLIC_BINAS_BASE_URL` + binas upload.

## B. Gamification — what's actually persisted (status answer)

**Already in Supabase `users` columns (migration 051+053), written by `lib/gamification.ts`:**
`hearts`, `energy`, `last_energy_updated_at`, `study_coins`, `xp`, `streak_days`, `longest_streak_days`, `last_study_date`, `gamification_enabled`.

- ✅ Cross-device works: state lives server-side; logging in elsewhere shows the same hearts/energy/coins/XP/streak.
- ✅ Leaderboard reads the real columns (migration 053).
- ✅ Study-answer XP/hearts wired via `recordAnswer` → `onStudyAnswer`.
- ✅ Paid-plan bypass (unlimited hearts/energy, Pro 2× coins) via `plan-client.ts`.
- [ ] **Header status pills** (🔥⚡❤️🪙 top bar) — not built; economy exists only inside the Games picker HUD.
- [ ] **Achievement grant logic** — `/api/achievements` serves data but nothing awards achievements yet.
- [ ] **Server-side validation** for XP/heart mutations (currently client-direct writes — fine for launch, cheatable).

## C. Unified search — one bar for everything

Goal restated: **one search bar that searches anything** — a subject, a book title, a specific chapter, a paragraph, or a study-set name.

- [ ] Extend `/search` (currently queries `study_sets` own+public, `workspace_items`, `tasks`, `calendar_events`) to also cover: content pages (`/[page]` catalog), books catalog (once it exists), and flashcard content (term/answer text within accessible sets).
- [ ] Search result types need distinct icons/links per entity (set vs. book-chapter vs. note vs. task).
- [ ] Ranking: title matches > description > content hits; keep `.limit()` pagination.

## D. Content format — "chapter JSON pipeline" explained + proposed schema

**What I meant:** today content lives as static `content/*.json` files rendered by `/[page]` routes — page-shaped, not study-shaped. A "pipeline" would turn book/chapter source material into structured JSON that powers summaries, flashcards, MCQs, and games uniformly.

**Proposed canonical formats (draft — needs your approval before any pipeline is built):**

```jsonc
// study_set v2 (what StudySetEditorView / create form should emit)
{
  "id": "uuid", "title": "...", "description": "...",
  "subject": "biology", "level": "hbo", "country": null,
  "is_public": false, "language": "en",
  "cards": [{ "id": "...", "front": "term", "back": "definition", "hint": "...", "image_url": null }]
}
```

```jsonc
// chapter_content — one per book chapter (powers hub tabs + games)
{
  "book": { "title": "...", "isbn": "...", "authors": ["..."], "subject": "...", "level": "..." },
  "chapter": { "number": 4, "title": "...", "page_range": [120, 138] },
  "summary": { "audio_url": null, "bullet_facts": ["...", "..."], "key_takeaways": ["..."] },
  "concepts": [{ "term": "...", "definition": "...", "example": "..." }],
  "mcqs": [{ "question": "...", "options": ["A","B","C","D"], "answer": 2, "explanation": "..." }],
  "true_false": [{ "statement": "...", "answer": true, "explanation": "..." }]
}
```

One JSON → flashcards tab, practice test tab, game loader, and (later) audio. This is the "professional format" — single source, no duplication.

## E. Chapter Hub — DECIDED: keep current mode grid

User prefers the existing `/study-sets/[id]` one-click mode grid — it IS the
learning page (one click → studying immediately). The 4-tab idea is dropped;
"Facts & Summary" becomes one card/mode fed by chapter JSON instead of a
separate page. Books get their own page structure (book → chapters → level
dropdown on the book page when multiple school levels supported).

It's essentially what `/study-sets/[id]` already is (mode grid → practice). Recommendation:

- **Keep the 4-tab IA** (Facts / Study List / Practice Test / Play Game) but implement it as the standard study-set page for *book chapters* — same component, chapter JSON as data source.
- Don't build a separate "hub" page — avoid duplicate surfaces (StudyFetch's clutter mistake).
- Facts tab needs the `chapter_content` schema above; audio needs §G.

## F. Continue Learning cards — easy, mostly exists

- `RecentBooksWidget` already on homepage (books by `last_opened_at`).
- [ ] Extend to study sets: "Continue Learning" row = last 3 opened **study sets** (title + thumbnail + resume button → `/study-sets/[id]` or last mode). Data source: `user_book_engagement`-style table or `study_set_progress.updated_at` — cheapest correct signal is a `last_opened_at` on `study_set_progress` (already updated on sync).

## G. Audio for summaries — voice quality options

Browser `speechSynthesis` = robotic, device-dependent — don't use.

| Option | Quality | Cost | Effort |
|---|---|---|---|
| **ElevenLabs API** | Best (lifelike NL/EN) | ~$0.30/1k chars | API call → store MP3 in Supabase Storage |
| **OpenAI TTS** | Very good | ~$15/1M chars | Same pattern, cheaper |
| **Google Cloud TTS / Polly** | Good (WaveNet/Neural) | cheap | More setup |
| **Pre-generate at import** | Same as above | one-time per chapter | Best UX: audio_url in chapter JSON, zero latency |

Recommendation: **pre-generate audio when chapter JSON is created** (pipeline step), store in Supabase Storage, `audio_url` field in schema. On-demand TTS only as fallback.

## H. Games — standalone HTML vs React? (answer: **React in-repo**)

> Full mechanics/features spec: `docs/GAMES_SPEC.md` — 9 games detailed +
> build order + `GameBridge` integration contract.

- You build the games → provide them to me.
- **Best path: you write game logic in plain HTML/JS/CSS (single file per game is fine), I port the mechanics into React components inside the app** — that gives us learning-set integration, energy/hearts hooks, i18n, and the design system for free.
- Standalone HTML *can* be iframe-embedded, but then coins/XP/hearts/streak can't reach the game without postMessage plumbing — doable but fragile. React port is cleaner.
- Suggested contract per game: expose `window.gameAPI = { start(terms, mcqs), onAnswer(correct), end(score) }` semantics — I'll wire it to `lib/gamification.ts` either way.

## I. Live classrooms & lobbies — feasibility (answer: **works, free tier OK to start**)

- Supabase **Realtime** (already used by artisan-daemon) supports presence + broadcast — enough for PIN-lobby quizzes at classroom scale (~30 students). Free tier exists.
- Architecture: lobby row in Supabase (`lobbies` table: PIN, host_id, chapter JSON ref, state) + Realtime channels per lobby for question/answer sync.
- Upgrade path if scale demands: PartyKit/Ably — but don't pay before you need it.
- [ ] New tables: `lobbies`, `lobby_players`, `lobby_events` (migration needed).

## L. Offline downloads — DEPRIORITIZED (user decision)

- Skipped for now — not the current focus. PWA offline was never great anyway;
  native iOS app (later, via Capacitor) will handle offline properly.
- Keep existing `OfflineStorage`/`useOfflineStudy` as-is; no new work.

## L2. iOS strategy — native app later

- PWA is not professional enough + weak offline → plan a **native iOS app**
  post-launch, most likely **Capacitor** wrapping the Next.js app (reuses all
  code, gets App Store presence + proper offline). Deferred, not cancelled.

## L3. (original offline section archived below)

<!--
- Already partial: `OfflineStorage` + `useOfflineStudy` for study sets; remote-set cache exists.
- [ ] Extend to: chapter summaries + audio files + MCQs (the `chapter_content` JSON) cached in IndexedDB; "Offline Downloads" tab in Library (§UX blueprint).
- [ ] Service-worker strategy for content pages (careful: Safari quirks — ties to §A iOS test).
-->

## L4. TTS — POST-LAUNCH (decided)

- Pre-generated MP3s (OpenAI TTS ~$0.015/chapter) in Supabase Storage →
  instant playback, zero user CPU. `piper-tts-web` rejected.
- Hosting: Supabase Storage free tier now; Cloudflare R2/B2 when a card exists.
- **SCOPE: post-launch. Pre-launch ships WITHOUT audio.**

- Requirement: instant playback on click, no generation on user's device.
- Candidates: pre-generated files (Supabase Storage / Cloudflare R2 free tier)
  vs server-side TTS API streamed on demand. `piper-tts-web` runs WASM on the
  user's machine = model download + CPU cost — rejected for UX reasons.

## J2. International filters — REVISED design (user decision)

- Search bar stays universal; NO level pills on search.
- Level selection (VMBO/HAVO/VWO etc.) lives **on the book/chapter page** as a
  dropdown, shown only when the book actually supports multiple levels.
- Level/Year/Country metadata stays generic (ISO codes, neutral bands) so all
  countries are equal citizens.

- Already partial: `OfflineStorage` + `useOfflineStudy` for study sets; remote-set cache exists.
- [ ] Extend to: chapter summaries + audio files + MCQs (the `chapter_content` JSON) cached in IndexedDB; "Offline Downloads" tab in Library (§UX blueprint).
- [ ] Service-worker strategy for content pages (careful: Safari quirks — ties to §A iOS test).

## J. International-first filters & i18n (answer: agreed, fix the design)

- **Drop the VO/HAVO/VWO-centric pills.** Replace with country-agnostic filters: `[All] [School] [University] [Professional/Non-fiction]` + optional `Level`/`Year`/`Country` fields that are *generic* (ISO country codes, grade bands) — never NL-specific labels.
- **English is the launch language**, Dutch stays as second locale.
- i18n is already structured for this: `public/locales/{en,nl}.json` + `useTranslation()` — adding a language = drop a new JSON file + register it. Keep all new strings keyed, no hardcoded text.
- Content metadata (`level`, `country`, `subject`) should use neutral taxonomies so India/Spain/Brazil/China users aren't second-class.

## K0. SCOPE DECISION (user, 2026-12-27)

**Pre-launch MUST include:** all 9 games, GDPR delete+export, report/takedown,
contact page, parental-consent checkbox, EN i18n, unified search, book pages,
mode grid (current layout kept), continue-learning cards, level dropdowns.
**Post-launch:** TTS audio, cookieless monitoring/analytics, paid plans UI,
native iOS app, offline mode.

## K. Compliance decisions (user answers, 2026-12-27)

- **Data minimization**: store almost nothing extra — email+password signup
  only, NO country/school/location at signup. Sets/progress/XP/streaks/uploads
  still stored (they're the product).
- **GDPR**: account deletion wipe button REQUIRED pre-launch (full cascade).
- **Data export**: "Export my data" REQUIRED pre-launch (GDPR Art. 20).
- **Age**: under-16 allowed + parental-consent checkbox at signup
  ("I am 18+ / I have parental consent").
- **Copyright**: AI-generated summaries only — NEVER scrape or reproduce book
  text. Admin needs full takedown control: report button on all content +
  admin takedown page + professional contact page for rights holders.
- **Cookies**: ZERO cookies — no banner needed. Auth via Supabase
  localStorage session (already cookieless). Analytics post-launch must be
  cookieless too (self-hosted Umami/Plausible or consent-free aggregate).
- **Monitoring**: post-launch, not pre-launch; cookieless only.
- **i18n**: day-1 = EN only. Later ALL languages equally (EN, NL, ES, FR,
  ZH, IT, PT, DE…) — NL has no privileged status.
- **Filters**: universal search; level dropdown lives on the BOOK page
  (shown only when the book supports multiple levels).

## K2. Original open questions

1. **Account deletion/GDPR** — required for EU launch; need a delete-account flow wiping users + related rows. Not built.
2. **Content licensing** — book summaries/ISBN catalog: whose content, under what license? Biggest legal risk in the whole plan.
3. **Age gate / COPPA** — students include minors; need age confirmation + parental consent handling for under-16s (EU GDPR-K).
4. **Data export** — users should be able to download their data (GDPR Art. 20).
5. **Uptime/monitoring** — Sentry env vars exist but unconfigured; error_logs table exists.
6. **Backup/DR** — Supabase managed backups on paid plan; free tier = daily backups only.
7. **Abuse controls** — public sets mean spam/public-content abuse; need report flow + admin takedown.
8. **Cookie/consent** — functional cookies only (no banner needed) — confirm legal review.
