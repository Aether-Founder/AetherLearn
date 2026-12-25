# Universal App Plan — Zero Onboarding, Allround Default, Modes & Gamification

> Status: **PLAN — not yet implemented**
> Date: 2026-12-25
> Goal: anyone can sign up and immediately use 100% of the app. No setup
> wizards, no forced popups. Everything configurable in Settings.

---

## 1. Guiding principles

- **Zero friction**: a new account lands on the homepage and can do
  anything immediately — search subjects, search books, create sets, read.
- **Modals only when necessary**: onboarding modals, install prompts and
  auto-opened pickers are removed. The theme picker survives only as a
  Settings button (explicit user action).
- **Allround by default**: every user starts in `allround` mode — full
  navbar, full dashboard, all features. Modes are a *view preference*,
  never a capability restriction.
- **No inference, no banners**: the app does NOT guess roles from behavior
  and never switches modes automatically. Mode changes only via Settings.
- **Settings is the single source of truth** for every preference that
  used to live in a modal/wizard.

---

## 2. Current onboarding surfaces (to be removed)

| # | Surface | Where | What it collects |
|---|---------|-------|------------------|
| 1 | `OnboardingPreferences` 4-step wizard | after register | language, country, education level, subjects → `language_code`, `country_code`, `educational_level`, `selected_subjects`, `onboarding_completed` |
| 2 | Theme picker auto-open | end of wizard | theme colors |
| 3 | `GradeOnboardingModal` | `/` and `/subjects` | `grade_level`, `track`, `grade_confirmed_year` (VMBO/HAVO/VWO only) |
| 4 | `RoleOnboardingModal` | `/` | `preferences.userRole` student/professional |
| 5 | `InstallPrompt` | layout (all pages) | PWA install nag |

`grade_level` is effectively dead data — nothing filters content by it;
it only gates the modals.

---

## 3. Phase 1 — Remove all onboarding gates

- `app/(auth)/register/page.tsx`: stop rendering `OnboardingPreferences`
  after signup → redirect straight to `/` (homepage, NOT `/subjects` —
  the user might be a professional).
- `app/page.tsx`: delete `needsOnboarding`, `GradeOnboardingModal`,
  `RoleOnboardingModal`, `chosenRole`/`roleSkipped` state and all
  related logic.
- `app/subjects/page.tsx`: delete `setupOpen` state + modal render +
  `aether-grade-setup-complete` localStorage check.
- `app/layout.tsx`: remove `<InstallPrompt />`.
- `components/onboarding/OnboardingPreferences.tsx`: remove the
  `openThemePicker()` call (component itself becomes unused → delete
  together with `InstallPrompt`, `GradeOnboardingModal`,
  `RoleOnboardingModal`, `InstallPrompt.tsx`).
- Keep reusable picker components for Settings:
  `LanguageSelection`, `CountrySelection`, `EducationalLevelSelection`,
  `SubjectSelection`, `ThemeSelectionModal` (opened via `openThemePicker()`
  only from a Settings button).
- `grade_level`, `grade_confirmed_year`, `track` columns stay in the DB
  (harmless legacy data) but nothing writes or requires them anymore.

---

## 4. Phase 2 — Settings becomes the complete preferences hub

Reorganize `app/settings/page.tsx` with a **left sidebar** of sections.
Every preference that any modal/wizard used to collect lives here:

| Section | Contents | Storage |
|---|---|---|
| **Profile** | name, username, bio, avatar (existing) | `users.*` |
| **Mode** | Allround (default) / Student / Professional | `preferences.userMode` |
| **Language** | `LanguageSelection` component | `language_code` |
| **Country** | `CountrySelection` component | `country_code` |
| **Education level** | `EducationalLevelSelection` (optional, informational) | `educational_level` |
| **Subjects** | `SubjectSelection` (optional) | `selected_subjects` |
| **Appearance** | Theme picker button → `openThemePicker()` | existing theme keys |
| **Gamification** | Auto / On / Off | `gamification_enabled` + pref |
| **Account** | existing account/danger-zone stuff | — |

Data migration (no SQL needed, all JSONB/columns already exist):

- `preferences.userRole === 'professional'` → `userMode: 'professional'`
- `preferences.userRole === 'student'` → `userMode: 'student'`
- missing/other → `userMode: 'allround'`
- Old `userRole` key can be removed once mapped (or kept as alias).

### 4a. Modal functionality transport map — nothing gets lost

Every modal did more than collect a field. Each behavior is explicitly
re-homed in Settings so removing the modal removes only the *timing*,
never the *capability*:

| Modal | Real functionality today | Transported to |
|---|---|---|
| `OnboardingPreferences` (wizard) | Auto-detects country+language via `detectLocationAndLanguage()` and pre-fills choices | Settings → Language/Country sections reuse the same detection as a **non-blocking suggestion** ("Detected: NL — use this?") — never auto-saves, never blocks |
| | Saves `language_code`, `country_code`, `educational_level`, `selected_subjects`, `onboarding_completed` to `users` | Settings → Language / Country / Education level / Subjects sections write the same columns on Save |
| | Writes `localStorage.aether_language` + calls `changeLanguage()` so UI switches instantly | Already implemented in Settings language save (lines ~441–462) — keep as-is |
| | Opens theme picker on completion | Removed entirely (was friction); theme picker becomes a Settings → Appearance button calling `openThemePicker()` |
| | Marks `onboarding_completed: true` | Column becomes obsolete — nothing reads it after Phase 1; leave stale values, stop writing |
| `GradeOnboardingModal` | Saves `grade_level`, `track`, `grade_confirmed_year` + localStorage keys (`user_grade_level`, `user_profile_track`, `user_grade_confirmed_year`, `user_selected_subjects`) | Settings → Education level section stores the *intent* in `educational_level`. `grade_level`/`track` stay optional legacy columns — an optional "Class / year (optional)" text field may be kept in Settings → Profile for users who want it, but nothing requires it |
| | Subject-picker step (ALL_SUBJECTS → `selected_subjects`) | Settings → Subjects section with `SubjectSelection` component |
| | Yearly re-confirm (`grade_confirmed_year !== currentSchoolYear` re-prompted every school year) | **Intentionally dropped** — no recurring prompts anywhere |
| `RoleOnboardingModal` | `saveUserRole()` merges `userRole` into `preferences` JSONB **without dropping other keys** | Settings → Mode selector writes `preferences.userMode` using the same merge pattern (`{...existing, userMode: value}`) |
| `ThemeSelectionModal` | `openThemePicker()` opens picker; theme applies live via `ThemeProvider` + localStorage (`aether-theme-colors`, `aether-selected-theme`) + layout's `beforeInteractive` script | Settings → Appearance gets a "Custom theme" button calling `openThemePicker()` — identical live-apply behavior, user-triggered only |
| `InstallPrompt` | PWA install banner (`beforeinstallprompt` / iOS instructions) | **Nothing to preserve** — deleted. PWA still installable via browser menu |

### 4b. What must NOT regress

- Language switching must still apply **instantly** (localStorage +
  `changeLanguage()`), not only after save.
- Theme changes must still apply **instantly** on selection.
- Navbar visibility preferences (Settings → Navigation) must compose
  with mode filtering: mode hides `subjects`/`books` *first*, then the
  user's own hidden-page preferences apply on top — a user can never
  re-enable a page their mode excludes, but all other manual
  show/hide choices keep working.
- `preferences` merges must never wipe sibling keys (`userRole`,
  `userMode`, `gamificationMode`, theme prefs, etc.).

---

## 5. Phase 3 — User modes (view preference only)

Stored as `users.preferences.userMode`: `'allround' | 'student' | 'professional'`.
Default for every account: **`allround`**.

### Navbar (top navbar AND bottom mobile dock — identical rules)

Navbar pages are already driven by `useNavbarPreferences`
(`NavVisibility` + `getVisiblePages()`). Mode filters the visible set:

| Mode | subjects (Vakken) | books (Boeken) | everything else |
|---|---|---|---|
| allround | ✓ | ✓ | ✓ |
| student | ✓ | ✗ | ✓ |
| professional | ✗ | ✓ | ✓ |

- Hidden pages remain fully functional: direct URL, global search and
  in-app links all still work. Mode only changes navigation, never access.
- Implementation: `useUserMode()` hook resolves mode →
  `getVisiblePages()` applies the filter → AppShell + bottom dock
  consume the same list automatically.

### Dashboard widgets per mode

| Mode | Widget shown |
|---|---|
| allround | **Recently read books** (+ existing subjects progress section stays) |
| professional | **Recently read books** (replaces subject-progress emphasis) |
| student | progress-per-subject widget + recently read books |

- `FirstSavedBookWidget` is **deleted** (it was a one-time test).
- New `RecentBooksWidget`: query `user_book_engagement` ordered by
  `last_opened_at` desc (limit ~3–5), show cover/title/author, click →
  `/books/{slug}`. Replaces it on the homepage for all modes.
- Stats row (Sets / Due / etc.) stays for all modes.

---

## 6. Phase 4 — Gamification v1: Hearts, Energy, Study Coins, XP, Streak

### Core rule
- `gamification_enabled` starts **OFF** for every account.
- Each learning set gets a **Games** mode button (next to Learn/Quiz).
- **The moment a game starts**, gamification activates *simultaneously* —
  hearts/energy/XP/streak all live from the first frame. No "finish a
  game first" delay.
- Settings → Gamification (Auto/On/Off) can always force it on or off.

### v1 scope (ship now)

| System | Rule |
|---|---|
| **Hearts** | 5 max. −1 per wrong flashcard/test answer, −1 per game death. Reset to 5 at midnight (simple daily reset). Paid plans: unlimited. |
| **Energy** | Free cap 100, starts 100. Arcade game start costs 20 (5 sessions). Regen +1 per 6 min (+10/hr), lazy-computed via `last_energy_updated_at` — no cron needed. Paid: unlimited. |
| **Study Coins** | Earned in games (~40–60 per run). Spend: +1 Heart = 100 coins, full Heart refill = 400 coins. |
| **XP** | +10 per correct answer / completed game. `Level = floor(sqrt(XP / 100))`. Single number + level bar. |
| **Daily Streak** | `streak_days` + `last_study_date`; +1 per day active, reset on miss. Streak Freeze purchasable with coins (cheap to add). |
| **Badges/Achievements** | **v2 — explicitly out of scope for launch.** |

### Plan tiers (displayed in UI; enforcement later)

| Feature | Basis (Free) | Plus €4.99/mo | Pro €9.99/mo |
|---|---|---|---|
| Hearts | 5/day (coin-refillable) | Unlimited | Unlimited |
| Energy | 100 cap, regen | Unlimited | Unlimited |
| AI summaries & custom sets | 2/week | 25/month | Unlimited |
| Flashcards | 50/month | 500/month | Unlimited |
| Game modes & hosting | solo + join lobbies | + host friend lobbies | + large classroom lobbies, 2× coins |
| Themes & modes | standard light/dark | all custom themes + prof/student mode | + exclusive avatar borders |
| Offline | last 1 chapter | 10 books/chapters | unlimited + audio |

- **Launch phase**: everything temporarily unlocked under a
  "Temporarily Free Launch" banner while the UI still shows the Basis vs
  Plus limits (value demonstration).
- Billing provider (Stripe etc.) and actual enforcement = separate
  project phase, not in this plan.

### Data model additions (`users` table — new migration)

```
hearts                      int  default 5
energy                      int  default 100
last_energy_updated_at      timestamptz
study_coins                 int  default 0
xp                          int  default 0
streak_days                 int  default 0
last_study_date             date
gamification_enabled        bool (exists)
preferences.userMode        jsonb key: 'allround'|'student'|'professional'
preferences.gamificationMode jsonb key: 'auto'|'on'|'off'
```

Energy regen is computed lazily on read (`energy + floor((now -
last_energy_updated_at)/6min)`, capped) — no background job.

---

## 7. File-by-file work items

**Removals**
- `app/(auth)/register/page.tsx` — drop wizard, redirect `/`
- `app/page.tsx` — remove onboarding gates + modals
- `app/subjects/page.tsx` — remove `setupOpen` modal
- `app/layout.tsx` — remove `<InstallPrompt />`
- Delete: `GradeOnboardingModal.tsx`, `RoleOnboardingModal.tsx`,
  `InstallPrompt.tsx`, `OnboardingPreferences.tsx`

**New**
- `lib/user-mode.ts` + `hooks/useUserMode.ts` — resolve
  `preferences.userMode` (default allround)
- `components/books/RecentBooksWidget.tsx` — replaces
  `FirstSavedBookWidget` (delete that file)
- Settings sections UI (sidebar layout) reusing existing picker
  components
- Games button on learning-set pages + gamification activation hook
- `supabase/migrations/051_gamification_economy.sql` — new columns

**Edits**
- `hooks/useNavbarPreferences.ts` — mode-aware `getVisiblePages()`
- `app/page.tsx` — render `RecentBooksWidget`, remove old widget/modal
  code, keep allround layout for every mode
- `app/settings/page.tsx` — sidebar sections + all new preferences
- `components/AppShell.tsx` + mobile dock — consume filtered nav
- `hooks/useGamificationEnabled.ts` — honor auto/on/off + game-start
  activation
- i18n: new strings NL + EN (mode labels, settings sections, games,
  hearts/energy/coins UI)

---

## 8. Open questions / assumptions

Assumptions made (flag if wrong):

1. Student mode dashboard shows BOTH progress-per-subject AND
   recently-read-books widgets; professional shows only recent books;
   allround shows both too. (Alternative: student = subjects only.)
2. "Temporarily Free Launch" banner is a dismissible top strip, not a
   modal — shown until billing ships.
3. Old `grade_level`/`track` data in existing profiles is left as-is;
   nothing reads it.
4. `user_book_engagement.last_opened_at` is populated reliably enough
   for "recently read" ordering (it is written on book open).
5. Billing/enforcement of the 3 tiers is a later phase — this plan only
   builds the UI limits display + economy counters.

Questions still open:

6. For "recently read books": how many to show (3? 5? horizontal shelf
   like BookCard row?) and should it appear above or below the stats row?
7. Study Coins earning rate: is ~40–60 per game run the target, or do
   you want a defined table (e.g., +10 per correct answer, +50 per
   completed game)?
8. Does the streak count *any* activity (opening app, studying, game)
   or only study/game actions?
9. Energy/Hearts UI placement: top bar indicator, per-page widget, or
   inside the games screen only for v1?
10. Should `educational_level`/`country`/`language` in Settings actually
    DO anything yet (filter subjects, change curriculum), or are they
    stored preferences for future personalization?
