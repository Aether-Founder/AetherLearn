/** @type {import('next').NextConfig} */
const fs = require('fs');
const path = require('path');

// Env vars are read ONLY from the process environment (Vercel project
// settings locally via .env.local, which Next.js loads automatically).
// A previous version fell back to parsing a committed .env_for_vercel file;
// that file contained a plaintext admin password and has been removed from
// the repo. Do NOT reintroduce file-based fallbacks for secrets.
// NEXT_PUBLIC_* values are inlined into the client bundle during
// `next build`, so a missing var cannot be fixed at runtime.

const resolvedSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const resolvedSupabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Build-time env diagnostics — visible in the Vercel build log.
console.log('[env-check] NEXT_PUBLIC_SUPABASE_URL:', resolvedSupabaseUrl || 'MISSING');
console.log(
  '[env-check] NEXT_PUBLIC_SUPABASE_ANON_KEY:',
  resolvedSupabaseAnonKey
    ? `set (length ${resolvedSupabaseAnonKey.length}, source: process.env)`
    : 'MISSING — set it in Vercel project env vars or .env.local'
);
console.log(
  '[env-check] SUPABASE_SERVICE_ROLE_KEY:',
  process.env.SUPABASE_SERVICE_ROLE_KEY ? 'set' : 'MISSING'
);

// Collect every App Router page/route path so we can tell Next's output file
// tracer which functions need the JSON content + locale files they read via
// fs at runtime. Without this, Vercel serverless functions ship without
// content/ and public/locales and those routes 500 in production.
function collectAppRoutes(dir, prefix = '') {
  const routes = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const isGroup = entry.name.startsWith('(') && entry.name.endsWith(')');
      routes.push(...collectAppRoutes(full, isGroup ? prefix : `${prefix}/${entry.name}`));
    } else if (entry.name === 'page.tsx' || entry.name === 'route.ts') {
      routes.push(prefix || '/');
    }
  }
  return routes;
}

const appRoutes = [...new Set(collectAppRoutes(path.join(__dirname, 'app')))];
const outputFileTracingIncludes = {};
for (const route of appRoutes) {
  const needsContent = route.startsWith('/api/') || route.startsWith('/subjects/');
  outputFileTracingIncludes[route] = needsContent
    ? ['./public/locales/**/*', './content/**/*', './public/admin-*.json']
    : ['./public/locales/**/*'];
  if (route.startsWith('/api/public-content/')) {
    outputFileTracingIncludes[route].push('./public/content/**/*.json');
  }
}

const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['localhost'],
  },
  experimental: {
    // Rewrites named imports from large packages to direct module imports,
    // significantly shrinking the client bundle (lucide-react ships ~1500 icons).
    optimizePackageImports: ['lucide-react'],
    outputFileTracingIncludes,
  },
  env: {
    NEXT_PUBLIC_SUPABASE_URL: resolvedSupabaseUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: resolvedSupabaseAnonKey,
  },
  // Routes were renamed from Dutch to English. Permanent redirects keep
  // old bookmarks, emails, and stored links working.
  async redirects() {
    const pairs = [
      ['bibliotheek', 'library'],
      ['cijfers', 'grades'],
      ['foutenlogboek', 'error-log'],
      ['groepen', 'groups'],
      ['huiswerk', 'homework'],
      ['instellingen', 'settings'],
      ['leer', 'learn'],
      ['leersets', 'study-sets'],
      ['lessen-notities', 'lesson-notes'],
      ['lessen', 'lessons'],
      ['notities', 'notes'],
      ['statistieken', 'statistics'],
      ['studie-modi', 'study-sets'],
      ['toets-planning', 'exam'],
      ['toetsweekvoorbereiding', 'exam'],
      ['toetsweekplanning', 'exam'],
      ['toetsweek', 'exam/schedule'],
      ['toegankelijkheid', 'accessibility'],
      ['vakken', 'subjects'],
      ['vandaag', 'today'],
      ['zoeken', 'search'],
    ];
    const redirects = pairs.flatMap(([from, to]) => [
      { source: `/${from}`, destination: `/${to}`, permanent: true },
      { source: `/${from}/:path*`, destination: `/${to}/:path*`, permanent: true },
    ]);
    redirects.push(
      { source: '/create/leerlijst/:path*', destination: '/create/learning-list/:path*', permanent: true },
      { source: '/edit/leerlijst/:path*', destination: '/edit/learning-list/:path*', permanent: true },
      // Study-set consolidation: /study-sets is canonical (phase 2).
      { source: '/decks', destination: '/study-sets', permanent: true },
      { source: '/decks/:path*', destination: '/study-sets/:path*', permanent: true },
      { source: '/create/learning-list', destination: '/study-sets/create', permanent: true },
      { source: '/create/learning-list/:path*', destination: '/study-sets/create/:path*', permanent: true },
      { source: '/edit/learning-list/:id', destination: '/study-sets/edit/:id', permanent: true },
      { source: '/edit/learning-list/:path*', destination: '/study-sets/edit/:path*', permanent: true },
      { source: '/subjects/:subjectId/begripskaarten/:path*', destination: '/subjects/:subjectId/concept-cards/:path*', permanent: true },
      { source: '/subjects/:subjectId/formulekaarten/:path*', destination: '/subjects/:subjectId/formula-cards/:path*', permanent: true },
      { source: '/subjects/:subjectId/bronnen', destination: '/subjects/:subjectId/sources', permanent: true },
      { source: '/admin/bronnen', destination: '/admin/sources', permanent: true },
      // Exam consolidation (phase 3): /exam is canonical. Order matters —
      // the study-set player rule must precede the subjects catch-all.
      { source: '/toetsweek2/study/:path*', destination: '/exam/study/:path*', permanent: true },
      { source: '/toetsweek2', destination: '/exam/subjects', permanent: true },
      { source: '/toetsweek2/:path*', destination: '/exam/subjects/:path*', permanent: true },
      { source: '/test-planning', destination: '/exam', permanent: true },
      { source: '/test-week', destination: '/exam/schedule', permanent: true },
      // /test-week/[page] was an alias of /[page] — preserve the content path.
      { source: '/test-week/:path*', destination: '/:path*', permanent: true },
      // /test-prep/[page] and /test-week/[page] were aliases of /[page].
      { source: '/test-prep', destination: '/exam', permanent: true },
      { source: '/test-prep/:path*', destination: '/:path*', permanent: true },
      { source: '/testweek', destination: '/exam', permanent: true },
      { source: '/testweek/:path*', destination: '/exam', permanent: true },
      // Quiz consolidation (phase 4): /daily-quiz is canonical — it now hosts
      // the daily quiz engine plus study-set quiz entry points.
      { source: '/quiz/daily', destination: '/daily-quiz', permanent: true },
      { source: '/quiz/:path*', destination: '/daily-quiz', permanent: true },
      // Practice-surface archive (phase 4.2): standalone recall/SR/mode
      // pages moved to archive/pages/ — quiz + stats live on real pages.
      { source: '/active-recall', destination: '/daily-quiz', permanent: true },
      { source: '/active-recall/:path*', destination: '/daily-quiz', permanent: true },
      { source: '/spaced-repetition', destination: '/daily-quiz', permanent: true },
      { source: '/spaced-repetition/:path*', destination: '/daily-quiz', permanent: true },
      { source: '/study-modes', destination: '/study-sets', permanent: true },
      { source: '/study-modes/:path*', destination: '/study-sets', permanent: true },
      { source: '/analytics/fsrs', destination: '/statistics', permanent: true },
      // Analytics cleanup (phase 5): /analytics and /graph were mock-data
      // demo pages — archived to archive/pages/. /statistics is canonical.
      { source: '/analytics', destination: '/statistics', permanent: true },
      { source: '/analytics/:path*', destination: '/statistics', permanent: true },
      { source: '/graph', destination: '/statistics', permanent: true },
      { source: '/graph/:path*', destination: '/statistics', permanent: true },
      // /study has no index page — the player lives at /study/[deck_id]/[mode].
      // Exact match only: '/study/:path*' must NOT redirect (it's the player).
      { source: '/study', destination: '/study-sets', permanent: true },
      // Lesson URL consolidation (phase 6.1): /subjects/[subjectId]/[pageId]
      // is canonical — it renders registry lessons, chapter browsers, and
      // subject-scoped JSON learn pages. /learn ignored subjectId entirely.
      { source: '/learn/:subjectId/:pageId', destination: '/subjects/:subjectId/:pageId', permanent: true },
      { source: '/learn/:subjectId', destination: '/subjects/:subjectId', permanent: true },
      { source: '/learn/:path*', destination: '/subjects', permanent: true },
      // Lesson-notes archive (phase 6.2): orphaned page merged conceptually
      // into /notes. Data (lesson_notes table) untouched — see
      // docs/feature-planning for the journaling revival idea.
      { source: '/lesson-notes', destination: '/notes', permanent: true },
      { source: '/lesson-notes/:path*', destination: '/notes', permanent: true },
      // Library rename (phase 6.3): /library was actually a public
      // study-set marketplace — canonical home is /study-sets/explore.
      { source: '/library', destination: '/study-sets/explore', permanent: true },
      { source: '/library/:path*', destination: '/study-sets/explore', permanent: true },
      // Binas viewer (phase 6.4): viewer is subject-agnostic — canonical
      // top-level route, subject-scoped path redirects.
      { source: '/subjects/scheikunde/binas', destination: '/binas', permanent: true },
      { source: '/subjects/scheikunde/binas/:path*', destination: '/binas', permanent: true },
      // Naming sweep (phase 7): admin exam-content manager renamed to
      // English; internal API/lib names (testweek2) intentionally kept.
      { source: '/admin/testweek2', destination: '/admin/exam-content', permanent: true },
      { source: '/admin/testweek2/:path*', destination: '/admin/exam-content/:path*', permanent: true }
    );
    return redirects;
  },
};

// PWA configuration for offline support and mobile responsiveness.
// NOTE: the active service worker is the hand-written public/sw.js
// (registered in ClientProviders). This next-pwa block stays disabled —
// the plugin crashes `next build` on Next 14.2 (empty pages-manifest).
let withPWA = (config) => config;
try {
  // @ducanh2912/next-pwa emits an empty pages-manifest on Next 14.2, which
  // crashes `next build` at "Collecting page data" (/_document ENOENT).
  // PWA is therefore opt-in via ENABLE_PWA=1 until the plugin is upgraded.
  if (process.env.ENABLE_PWA !== '1') throw new Error('PWA disabled (set ENABLE_PWA=1 to enable)');
  const pwaModule = require('@ducanh2912/next-pwa');
  const createPWAConfig = pwaModule.default || pwaModule;
  withPWA = createPWAConfig({
    dest: 'public',
    register: true,
    skipWaiting: true,
    // Dev servers must never run the SW (stale precache breaks HMR);
    // production builds opt in via ENABLE_PWA=1.
    disable: process.env.NODE_ENV === 'development' || process.env.ENABLE_PWA !== '1',
    buildExcludes: [/middleware-manifest-json$/],
    // public/binas holds ~413 MB of PDF chunks. Precached files are fully
    // downloaded on first visit, which saturated the network and left
    // first-time visitors staring at a blank background. They stay
    // NetworkOnly via the runtimeCaching rule below.
    publicExcludes: ['!noprecache/**/*', '!binas/**'],
    workboxOptions: {
      disableDevLogs: true,
      navigateFallback: '/offline',
      navigateFallbackDenylist: [/^\/api\//, /^\/_next\//, /\/binas\//, /\/content\//],
      runtimeCaching: [
        {
          // The Binas chunks are ~412 MiB in total. Caching them in the
          // service worker would blow the browser's Cache Storage quota, so
          // they are always served straight from the network.
          urlPattern: /\/binas\//,
          handler: 'NetworkOnly',
        },
        {
          urlPattern: /^(?!.*\/binas\/).*$/,
          handler: 'NetworkFirst',
          options: {
            cacheName: 'offlineCache',
            expiration: {
              maxEntries: 200,
              maxAgeSeconds: 24 * 60 * 60 * 30, // 30 days
            },
            cacheableResponse: {
              statuses: [0, 200],
            },
          },
        },
        {
          urlPattern: /\.(?:js|css|ttf|woff2?|svg|png|jpg|jpeg|gif|webp)$/,
          handler: 'CacheFirst',
          options: {
            cacheName: 'static-assets',
            expiration: {
              maxEntries: 200,
              maxAgeSeconds: 24 * 60 * 60 * 30, // 30 days
            },
          },
        },
        {
          urlPattern: /\.(?:png|jpg|jpeg|svg|webp)$/,
          handler: 'CacheFirst',
          options: {
            cacheName: 'images',
            expiration: {
              maxEntries: 200,
              maxAgeSeconds: 24 * 60 * 60 * 30, // 30 days
            },
          },
        },
      ],
    },
  });
} catch (error) {
  console.warn(
    '[AetherLearn] PWA configuration skipped: ' + error.message
  );
}

module.exports = withPWA(nextConfig);
