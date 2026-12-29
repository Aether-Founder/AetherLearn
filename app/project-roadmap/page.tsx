import type { Metadata } from 'next';
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Circle,
  Clock3,
  Compass,
  CreditCard,
  Gamepad2,
  Languages,
  Layers3,
  Search,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react';
import './roadmap.css';

export const metadata: Metadata = {
  title: 'Project roadmap | AetherLearn',
  description: 'A clear view of AetherLearn’s current progress, launch scope, and delivery plan.',
};

const navItems = [
  ['overview', 'Overview'],
  ['completed', 'Completed'],
  ['remaining', 'Remaining'],
  ['phases', 'Phased plan'],
  ['timeline', 'Timeline'],
] as const;

/* ------------------------------------------------------------------ */
/*  FINISHED — verified working in the codebase                        */
/* ------------------------------------------------------------------ */

const delivered = [
  {
    icon: ShieldCheck,
    title: 'Accounts, profiles & privacy-first signup',
    detail: 'Supabase auth (email/Google/Apple), lazy registration with zero onboarding walls, settings hub, user modes, and EN-first i18n via locale files.',
    tags: ['Authentication', 'i18n', 'Privacy'],
  },
  {
    icon: BookOpen,
    title: 'Study sets, FSRS & cloud progress',
    detail: 'Supabase-backed study sets with public/private toggle, per-user FSRS scheduling rows, share links, progress sync across devices, and a public explore library.',
    tags: ['Study sets', 'FSRS', 'Supabase'],
  },
  {
    icon: Sparkles,
    title: 'Gamification economy',
    detail: 'Hearts, energy, Study Coins, XP and streaks persisted per user in Supabase — working across devices. Leaderboard, achievement and streak APIs, paid-plan bypasses, arcade energy/coin wiring.',
    tags: ['Hearts', 'Coins', 'XP', 'Leaderboard'],
  },
  {
    icon: Gamepad2,
    title: 'Game platform + Study Runner',
    detail: 'Reusable iframe game bridge, /games hub, in-study-set Arcade picker, and the first arcade title live: a 3D endless runner with five power-ups including Jetpack and synthesized sound.',
    tags: ['Games', 'Study Runner', 'Economy'],
  },
  {
    icon: Layers3,
    title: 'Content infra, books & admin CMS',
    detail: 'Structured content pages, subject/chapter/book surfaces, admin authoring routes, and the Artisan upload pipeline: inbox bucket → queue → local daemon → automatic cloud purge.',
    tags: ['Content', 'Admin', 'Artisan'],
  },
  {
    icon: Compass,
    title: 'Exams, plans & agenda',
    detail: 'Exam and subject planning, generated study plans, cloud-synced agenda, calendar, homework streaks, and task workflows.',
    tags: ['Exam hub', 'Planning'],
  },
  {
    icon: CreditCard,
    title: 'Billing infrastructure (UI hidden)',
    detail: 'Stripe checkout, portal, signed webhook, plan-aware limits, monthly + yearly price structure — built and ready; plans stay invisible until the May 2027 paid launch by design.',
    tags: ['Stripe', 'Plans', 'API'],
  },
  {
    icon: ShieldCheck,
    title: 'Security & infrastructure hardening',
    detail: 'Row-level security on study data, service-role-only source bucket, rate limiting on API routes, query pagination, path-traversal guards, zero non-essential cookies.',
    tags: ['RLS', 'Rate limits', 'Privacy'],
  },
];

/* ------------------------------------------------------------------ */
/*  NOT FINISHED — every open item, split PRE-LAUNCH / POST-LAUNCH     */
/* ------------------------------------------------------------------ */

type Subtask = { label: string; done?: boolean };
type Workstream = {
  priority: string;
  tone: 'must' | 'later' | 'debt';
  icon: LucideIcon;
  title: string;
  detail: string;
  subtasks: Subtask[];
};

const preLaunch: Workstream[] = [
  {
    priority: 'Blocks launch',
    tone: 'must',
    icon: ShieldAlert,
    title: 'Production setup & migrations (dashboard work)',
    detail: 'Code is ready; the live Supabase project and env vars are not configured yet. Nothing enforces limits or billing until these are done.',
    subtasks: [
      { label: 'Apply migrations 051–056 in Supabase SQL Editor (gamification, leaderboard, usage events, plan columns, Artisan purge)' },
      { label: 'Run migration 052 test checklist (docs/STUDY_SET_FSRS_SUPABASE.md)' },
      { label: 'Set UPSTASH_REDIS_REST_URL + TOKEN (activates rate limits)' },
      { label: 'Set ARTISAN_WEBHOOK_SECRET (enables automation endpoint)' },
      { label: 'Set STRIPE_SECRET_KEY + 4 STRIPE_PRICE_* IDs (Plus/Pro × monthly/yearly) + STRIPE_WEBHOOK_SECRET; register webhook → /api/billing/webhook' },
      { label: 'Enable Stripe Adaptive Pricing + charm price points' },
      { label: 'Upload public/binas 413MB → Supabase Storage (script ready) + set NEXT_PUBLIC_BINAS_BASE_URL, then remove folder from repo' },
      { label: 'Set NEXT_PUBLIC_APP_URL for correct billing redirects' },
      { label: 'SMTP/custom email setup' },
      { label: 'OAuth callback URL verification on prod domain' },
      { label: 'Real-device iOS Safari test' },
    ],
  },
  {
    priority: 'Blocks launch',
    tone: 'must',
    icon: BookOpen,
    title: 'Content catalog: schema, books & unified search',
    detail: 'The core promise — search any book/topic → chapter summaries — has infra but no catalog. Biggest product gap.',
    subtasks: [
      { label: 'Define and validate chapter_content JSON schema (summary/concepts/MCQs/true-false)', done: true },
      { label: 'Create chapter_content and book_chapters migration using existing books table', done: true },
      { label: 'Write scripts/upload_chapter_content.mjs (local JSON → Supabase upsert)', done: true },
      { label: 'Build book page: chapter list + level dropdown (only when book supports multiple levels)', done: true },
      { label: 'Generic international subject taxonomy (no NL-only structure)', done: true },
      { label: 'Unified search bar: books, chapters, subjects, sets, paragraphs — no education-system pills', done: true },
      { label: 'Continue-learning cards on home ("Continue: [set title]" → study set page)', done: true },
      { label: '"Facts & Summary" card on study-set page fed by chapter JSON', done: true },
    ],
  },
  {
    priority: 'Blocks launch',
    tone: 'must',
    icon: Gamepad2,
    title: 'Arcade game roster — Category A (6 remaining)',
    detail: 'Study Runner and the shared bridge, gates, lobby service and score sync are implemented. Six game prototypes remain blocked on supplied HTML assets. Beat Recall was removed (no music in games); Brain Pong 1v1 moved to post-launch. Apply migration 061 and verify Realtime in Supabase.',
    subtasks: [
      { label: 'Study Runner — live with jetpack + economy wiring', done: true },
      { label: 'Term Sniper — blocked on HTML prototype' },
      { label: 'Brain Crush — blocked on HTML prototype' },
      { label: 'Fact Blast — blocked on HTML prototype' },
      { label: 'Knowledge Kitchen — blocked on HTML prototype' },
      { label: 'Brain Pong 1v1 — post-launch (multiplayer, needs lobby infra)', done: true },
      { label: 'Study Kart — blocked on HTML prototype' },
      { label: 'Live Classroom & Friend Host — blocked on HTML prototype' },
      { label: 'Bullet-Time gate mechanic (20% slow-mo + blur, ~3s, in-world answers)', done: true },
      { label: 'Study-question integration: game emits question event → answers from active study set → hearts/XP', done: true },
      { label: 'Lobby tables (lobbies/lobby_players/lobby_events) + Supabase Realtime', done: true },
      { label: 'Per-game high scores in Supabase (study games still localStorage-only)', done: true },
      { label: 'Add /games link to main navigation', done: true },
    ],
  },
  {
    priority: 'Blocks launch',
    tone: 'must',
    icon: ShieldCheck,
    title: 'EU compliance pack',
    detail: 'Account controls, reporting and consent are implemented. Apply migration 058 and verify them in the live environment before launch. The consent checkbox records self-declaration.',
    subtasks: [
      { label: 'Implement account deletion with reauthentication and storage cleanup', done: true },
      { label: 'Implement authenticated JSON data export', done: true },
      { label: 'Add age or guardian permission acknowledgement at signup', done: true },
      { label: 'Add content reports and protected admin takedown review', done: true },
      { label: 'Build rights-holder contact page', done: true },
      { label: 'Audit signup fields for data minimization', done: true },
      { label: 'Verify production cookies and network requests for nonessential tracking' },
      { label: 'Apply migration 058 and verify export, deletion, takedowns, contact email and cookies in production' },
    ],
  },
  {
    priority: 'Launch essential',
    tone: 'must',
    icon: Sparkles,
    title: 'Gamification polish & coin economy',
    detail: 'Server-controlled economy, achievement grants, header indicators and the coin shop are implemented. Apply migration 059 and verify against Supabase before launch.',
    subtasks: [
      { label: 'Header status pills (🔥 streak / ⚡ energy / ❤️ hearts / 🪙 coins) outside Games picker', done: true },
      { label: 'Achievement grant logic — server evaluates persisted activity and grants definitions', done: true },
      { label: 'Server-side validation for XP/hearts/streak mutations', done: true },
      { label: 'lib/coins.ts — unified price/spend helper for all coin sinks', done: true },
      { label: 'Coin shop UI: themes, color palettes, fonts, avatar borders (first non-game sink)', done: true },
    ],
  },
  {
    priority: 'Launch essential',
    tone: 'must',
    icon: Search,
    title: 'Library & navigation UX',
    detail: 'Discovery surfaces exist but are not organized for launch.',
    subtasks: [
      { label: 'Library page tabs: My Study Sets / Saved Books (offline downloads — post)', done: true },
      { label: '"+ Create" variants on Library: PDF→Artisan, photo→editor attach, text→inline paste-to-set, New Set', done: true },
      { label: 'Core nav pages: Search / Library / Games / Profile (desktop nav + mobile dock + EN/NL)', done: true },
      { label: 'Profile page: XP level bar, plan badge, theme switcher, PWA install button', done: true },
      { label: 'Usage meters UI — plan limits shown before the wall (/api/usage + UsageMeters)', done: true },
    ],
  },
  {
    priority: 'Post-beta cleanup',
    tone: 'later',
    icon: Layers3,
    title: 'Cleanup & verification pass',
    detail: 'Post-beta hygiene and remaining query hardening — not launch-blocking.',
    subtasks: [
      { label: 'Run 060_drop_dead_tables.sql post-beta (decks+cards; spaced_repetition_items needs /today rewire first)' },
      { label: 'Worst unpaginated queries capped (.limit); ~50 bounded/admin queries remain low priority' },
      { label: 'Optional: artisan daemon → /api/artisan/webhook purge call (endpoint live; daemon-side config)' },
      { label: 'Consolidate legacy decks/cards vs study_sets/flashcards paths' },
    ],
  },
];

const postLaunch: Workstream[] = [
  {
    priority: 'May 2027',
    tone: 'debt',
    icon: CreditCard,
    title: 'Monetization go-live (paid plans)',
    detail: 'Billing infra is built; UI and Stripe dashboard activation happen at paid launch. Monthly + yearly plans, no one-time.',
    subtasks: [
      { label: 'Plans/checkout UI — monthly €4.99/€9.99 + yearly €39.99/€79.99 (~2 months free), yearly shown as "Most popular"' },
      { label: 'Flip NEXT_PUBLIC_LAUNCH_UNLIMITED off + enforce PLAN_LIMITS' },
      { label: 'Stripe webhook live verification + Adaptive Pricing charm prices' },
      { label: 'Win-back flow: one respectful upgrade prompt when free user hits a limit twice' },
      { label: 'Optional later: student verification discount (UNiDAYS/Student Beans)' },
    ],
  },
  {
    priority: 'Post-launch epic',
    tone: 'debt',
    icon: Gamepad2,
    title: 'Category B — meta-progression multiplayer games',
    detail: 'No in-game study; studying earns coins → upgrades → win matches. Needs shared backend: player_inventory, player_stats (ELO), matches, upgrade_catalog, leagues. Spec: docs/GAMES_SPEC.md §Category B.',
    subtasks: [
      { label: 'Shared backend: player_inventory, player_stats, matches, upgrade_catalog tables + APIs' },
      { label: 'Study FC — football, Ultimate Team squad building (recommended first)' },
      { label: 'Card Clash — card battler, decks generated from study sets' },
      { label: 'Guild Championship — study clubs pooling coins, weekly tournaments (maps to /groups)' },
      { label: 'Territory Wars — Risk-lite strategy' },
      { label: 'Arena Squad — 4v4 team shooter' },
      { label: 'Velocity League — Study Kart multiplayer cups' },
      { label: 'Tower Dominion — co-op/async tower defense' },
      { label: 'Puzzle Royale — async puzzle battles' },
    ],
  },
  {
    priority: 'Post-launch epic',
    tone: 'debt',
    icon: Users,
    title: 'Category B2 — 1v1 arena & versus games',
    detail: 'All 1v1 multiplayer-first; full "mod menu" of stats earned with Study Coins only. Shares B backend + lobby infra. Spec: docs/GAMES_SPEC.md §Category B2.',
    subtasks: [
      { label: 'Knockout Brawl — Brawl Stars-style 1v1 (scales to 3–5 players later)' },
      { label: 'Turbo League — Rocket League clone (cars/engines/turbo/wraps)' },
      { label: 'Ping Pong Duel — smallest 1v1 build, validates netcode + inventory API' },
      { label: 'Head Ballers — head soccer/basketball (one engine, two rulesets)' },
      { label: 'Clash Royale-style — 1v1 lane-pushing deck battler' },
      { label: 'Cops & Run — asymmetric police vs thief chase' },
      { label: 'Kickboxing Arena — 3D fighter, Fight Night-lite' },
      { label: 'Neon Strike — 3D shooter 1v1 (hardest: netcode)' },
      { label: 'Smash Arena — platform fighter (hardest overall)' },
    ],
  },
  {
    priority: 'Post-launch',
    tone: 'debt',
    icon: Languages,
    title: 'Audio, analytics, iOS & languages',
    detail: 'Explicitly deferred until after the free launch.',
    subtasks: [
      { label: 'TTS audio — pre-gen MP3s → Supabase Storage → instant playback' },
      { label: 'Cookieless monitoring/analytics (buttons, pages, timing — no cookies, no banner)' },
      { label: 'Native iOS app via Capacitor (replaces PWA for offline + App Store)' },
      { label: 'Offline mode — chapters, summaries, study sets downloadable' },
      { label: 'Additional languages (NL/ES/FR/ZH/IT/PT/DE equal-status via locale files)' },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Phases & timeline — launch goal: early Feb 2027 (free until May)   */
/* ------------------------------------------------------------------ */

const phases = [
  {
    number: '01',
    title: 'Content catalog & search',
    window: 'Dec 28 – Jan 11 · ~2 wks',
    summary: 'Ship the chapter_content schema, book pages and unified search — the product core.',
    tasks: [
      'chapter_content schema + tables + upload script',
      'Book pages with level dropdowns + subject taxonomy',
      'Unified search + continue-learning cards + Facts card',
    ],
    icon: BookOpen,
  },
  {
    number: '02',
    title: 'Game roster & gamification polish',
    window: 'Dec 28 – Jan 25 · parallel',
    summary: 'Port each new game HTML via GameFrame; add question gates, lobbies, header pills, coin shop and achievement grants.',
    tasks: [
      '8 arcade games integrated as HTML prototypes arrive',
      'Bullet-Time gates + study-question events + lobbies',
      'Header pills, achievement logic, server validation, coin shop',
    ],
    icon: Gamepad2,
  },
  {
    number: '03',
    title: 'Compliance & production setup',
    window: 'Jan 4 – Jan 25 · ~3 wks',
    summary: 'EU compliance pack plus all dashboard/env configuration.',
    tasks: [
      'GDPR delete/export, consent checkbox, report/takedown, contact page',
      'Migrations 051–056 applied, all env vars set',
      'iOS Safari test, binas storage migration, rate-limit check',
    ],
    icon: ShieldCheck,
  },
  {
    number: '04',
    title: 'Beta, polish & free launch',
    window: 'Jan 25 – Feb 1+ · ~1 wk',
    summary: 'Small-cohort beta, fix what matters, launch free.',
    tasks: [
      'Pilot cohort + weekly bug triage',
      'Freeze scope; launch free-until-May-2027',
      'Marketing push once live',
    ],
    icon: Clock3,
  },
];

const milestones = [
  { week: '01', date: 'Jan 4', title: 'Catalog live', text: 'chapter_content schema + first book pages searchable.' },
  { week: '02', date: 'Jan 11', title: 'Games expanding', text: '3–4 arcade titles live; compliance pack done.' },
  { week: '03', date: 'Jan 18', title: 'Full roster + beta', text: 'All Category A games + lobbies; small-cohort beta opens.' },
  { week: '04', date: 'Jan 25', title: 'Production verified', text: 'Migrations applied, env set, iOS checked, bugs triaged.' },
  { week: '05', date: 'Feb 1', title: 'FREE LAUNCH', text: 'Public release, free until May 2027 to grow the user base.' },
  { week: '06', date: 'May 2027', title: 'Paid plans on', text: 'Basis/Plus/Pro monthly + yearly go live once free base is established.' },
];

function SectionHeading({
  kicker,
  title,
  body,
}: {
  kicker: string;
  title: string;
  body: string;
}) {
  return (
    <div className="roadmap-heading">
      <span className="roadmap-kicker">{kicker}</span>
      <h2>{title}</h2>
      <p>{body}</p>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  detail,
  tags,
}: {
  icon: LucideIcon;
  title: string;
  detail: string;
  tags: string[];
}) {
  return (
    <article className="feature-card">
      <span className="feature-icon"><Icon size={18} strokeWidth={1.7} /></span>
      <div>
        <div className="feature-title-row">
          <h3>{title}</h3>
          <span className="status-pill status-finished"><Check size={12} /> FINISHED</span>
        </div>
        <p>{detail}</p>
        <div className="tag-row">{tags.map((tag) => <span className="subtle-tag" key={tag}>{tag}</span>)}</div>
      </div>
    </article>
  );
}

function WorkstreamList({ items, groupLabel }: { items: Workstream[]; groupLabel: string }) {
  return (
    <>
      <div className="scope-group-label">{groupLabel}</div>
      <div className="scope-list">
        {items.map((item, index) => {
          const Icon = item.icon;
          const openSub = item.subtasks.filter((s) => !s.done).length;
          return (
            <article className="scope-item" key={item.title}>
              <span className="scope-index">{String(index + 1).padStart(2, '0')}</span>
              <div className="scope-main">
                <div className="scope-title-row">
                  <h3>{item.title}</h3>
                  <span className={`status-pill ${openSub ? 'status-open' : 'status-finished'}`}>
                    {openSub > 0 ? `${openSub} NOT FINISHED` : 'FINISHED'}
                  </span>
                </div>
                <p>{item.detail}</p>
                <ul className="subtask-list">
                  {item.subtasks.map((sub) => (
                    <li key={sub.label} className={sub.done ? 'subtask-done' : 'subtask-open'}>
                      {sub.done ? <Check size={12} /> : <Circle size={10} />}
                      <span>{sub.label}</span>
                      <em className={`subtask-status ${sub.done ? 'status-finished' : 'status-open'}`}>
                        {sub.done ? 'FINISHED' : 'NOT FINISHED'}
                      </em>
                    </li>
                  ))}
                </ul>
              </div>
              <Circle className={`scope-indicator ${item.tone}`} size={14} />
            </article>
          );
        })}
      </div>
    </>
  );
}

export default function ProjectRoadmapPage() {
  const all = [...preLaunch, ...postLaunch];
  const openCount = all.reduce(
    (n, item) => n + item.subtasks.filter((s) => !s.done).length,
    0
  );
  const doneSubtasks = all.reduce(
    (n, item) => n + item.subtasks.filter((s) => s.done).length,
    0
  );
  const totalSubtasks = all.reduce((n, item) => n + item.subtasks.length, 0);
  const progressPercent = totalSubtasks ? Math.round((doneSubtasks / totalSubtasks) * 100) : 0;
  const openWorkstreams = all.filter((item) => item.subtasks.some((sub) => !sub.done)).length;
  const preOpen = preLaunch.reduce(
    (n, item) => n + item.subtasks.filter((s) => !s.done).length,
    0
  );

  return (
    <main className="roadmap-page">
      <header className="roadmap-nav">
        <a className="brand-lockup" href="#overview" aria-label="AetherLearn roadmap home">
          <span className="brand-mark">A</span>
          <span>Aether<span className="brand-light">Learn</span></span>
        </a>
        <nav aria-label="Roadmap sections">
          {navItems.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
        <span className="development-badge"><i /> In development</span>
      </header>

      <section className="hero section-wrap" id="overview">
        <div className="hero-copy">
          <span className="eyebrow"><span /> PROJECT ROADMAP <span className="eyebrow-date">· UPDATED 27 DEC 2026</span></span>
          <h1>Make learning<br /><em>feel within reach.</em></h1>
          <p className="hero-description">AetherLearn brings study materials, practice, and planning into one calm workspace. The platform foundation, gamification economy and first arcade game are finished; the launch push builds the content catalog, remaining games and EU compliance.</p>
          <a className="hero-link" href="#completed">See what's finished <ArrowDownRight size={16} /></a>
        </div>
        <aside className="progress-card" aria-label="Roadmap progress estimate">
          <div className="progress-topline"><span>ROADMAP PROGRESS</span><span className="progress-period">LAUNCH TRACK</span></div>
          <div className="progress-number">{progressPercent}<span>%</span></div>
          <div className="progress-track" role="progressbar" aria-label="Tasks finished" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progressPercent}%` }} /></div>
          <div className="progress-caption"><span>Core platform + first game live</span><span>{preOpen} pre-launch tasks open</span></div>
          <div className="progress-rule" />
          <div className="metric-row">
            <div><strong>{doneSubtasks}/{totalSubtasks}</strong><span>Tasks done / total</span></div>
            <div><strong>{openWorkstreams}</strong><span>Workstreams open</span></div>
            <div><strong>Feb 1</strong><span>Free launch goal</span></div>
          </div>
          <p className="estimate-note">Task counts update from the individual rows below. Free launch targets ~Feb 1 2027. Paid plans are planned for May 2027.</p>
        </aside>
        <div className="hero-footnote"><span>01 / AETHERLEARN</span><span>Product · Learning · Delivery</span></div>
      </section>

      <section className="section-wrap content-section" id="completed">
        <SectionHeading kicker="01 — FINISHED" title="A real platform to build on." body="Verified in the current routes, components, APIs, schema migrations, and the live status board (docs/STATUS_BOARD.md). Every card below is FINISHED — working in the codebase today." />
        <div className="feature-grid">{delivered.map((feature) => <FeatureCard key={feature.title} {...feature} />)}</div>
        <div className="evidence-note"><span className="evidence-dot" /><p><strong>Implementation evidence</strong> · Next.js App Router, Supabase auth/RLS/migrations, FSRS-synced study sets, gamification economy, Stripe billing API, game bridge with Study Runner live, and admin tools are present in the repository.</p></div>
      </section>

      <section className="remaining-band" id="remaining">
        <div className="section-wrap content-section">
          <SectionHeading kicker="02 — NOT FINISHED" title="Every open task, itemized." body={`${openCount} tasks remain across ${all.length} workstreams — ${preLaunch.length} must ship before the ~Feb 1 free launch, ${postLaunch.length} follow after. Each workstream lists its subtasks: FINISHED items are checked off, everything else is NOT FINISHED.`} />
          <WorkstreamList items={preLaunch} groupLabel={`PRE-LAUNCH — must finish before ~Feb 1 (${preLaunch.length} workstreams)`} />
          <WorkstreamList items={postLaunch} groupLabel={`POST-LAUNCH — after the free launch (${postLaunch.length} workstreams)`} />
          <p className="scope-footnote">Source of truth: docs/STATUS_BOARD.md (updated every commit). Category B/B2 multiplayer games are post-launch epics — the shared backend (inventory/stats/matches) is the first task when they start.</p>
        </div>
      </section>

      <section className="section-wrap content-section phases-section" id="phases">
        <SectionHeading kicker="03 — HOW WE GET THERE" title="Four focused phases." body="Content catalog first (it powers search, study sets and games), games and compliance in parallel, then a measured free launch around Feb 1." />
        <div className="phase-grid">
          {phases.map((phase) => {
            const Icon = phase.icon;
            return (
              <details className="phase-card" key={phase.number} open={phase.number === '01'}>
                <summary>
                  <span className="phase-number">{phase.number}</span>
                  <span className="phase-icon"><Icon size={17} strokeWidth={1.7} /></span>
                  <span className="phase-summary"><span className="phase-window">{phase.window}</span><strong>{phase.title}</strong></span>
                  <span className="phase-toggle">+</span>
                </summary>
                <div className="phase-detail"><p>{phase.summary}</p><ul>{phase.tasks.map((task) => <li key={task}><Check size={13} />{task}</li>)}</ul></div>
              </details>
            );
          })}
        </div>
      </section>

      <section className="timeline-band" id="timeline">
        <div className="section-wrap content-section">
          <SectionHeading kicker="04 — TARGET WINDOW" title="A measured path to launch." body="Planning view from today, 27 December 2026. The free launch goal is ~Feb 1 2027 — aggressive but achievable if the catalog schema is approved and game HTML files keep arriving." />
          <div className="timeline-track">
            {milestones.map((milestone, index) => (
              <article className={`milestone ${index === milestones.length - 1 ? 'milestone-final' : ''}`} key={milestone.week}>
                <div className="milestone-marker"><span>{index === milestones.length - 1 ? <ArrowUpRight size={14} /> : milestone.week}</span></div>
                <span className="milestone-date">{milestone.date}</span>
                <h3>{milestone.title}</h3>
                <p>{milestone.text}</p>
              </article>
            ))}
          </div>
          <div className="launch-callout"><div><span className="callout-label">CURRENT TARGET</span><strong>Free launch: ~Feb 1 2027</strong><p>Free until May 2027 to grow the user base; paid plans (Basis/Plus/Pro — monthly + yearly) activate in May once the free base is established.</p></div><span className="callout-icon"><Clock3 size={21} /></span></div>
        </div>
      </section>

      <footer className="roadmap-footer section-wrap">
        <a className="brand-lockup" href="#overview"><span className="brand-mark">A</span><span>Aether<span className="brand-light">Learn</span></span></a>
        <p>Built for steady progress. Planned with care.</p>
        <a href="#overview" className="back-top">Back to top <ArrowUpRight size={14} /></a>
      </footer>
    </main>
  );
}
