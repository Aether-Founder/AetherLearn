# API route inventory

Generated from `app/api/**/route.ts` on 2026-12-30. Signals are lexical, including imported helpers and comments. A dash means no direct match, not public access. Handler present means implementation exists in source, with runtime behavior unverified. Placeholder signals require manual review.

| Route and source | Methods | Source status | Auth signal lines | Other review signals |
|---|---|---|---|---|
| `/api/account/consent` · [app/api/account/consent/route.ts:1](../../app/api/account/consent/route.ts#L1) | GET:4, POST:13 | Handler present, unverified | 2, 5, 14 | privileged client 7, 18 |
| `/api/account/delete` · [app/api/account/delete/route.ts:1](../../app/api/account/delete/route.ts#L1) | POST:5 | Handler present, unverified | 3, 6 | privileged client 20, 27; RPC 21, 31 |
| `/api/account/export` · [app/api/account/export/route.ts:1](../../app/api/account/export/route.ts#L1) | GET:4 | Handler present, unverified | 2, 5 | privileged client 7; RPC 7 |
| `/api/achievements/new` · [app/api/achievements/new/route.ts:1](../../app/api/achievements/new/route.ts#L1) | GET:8 | Handler present, unverified | 2, 9 | privileged client 2, 14 |
| `/api/achievements` · [app/api/achievements/route.ts:1](../../app/api/achievements/route.ts#L1) | GET:9 | Handler present, unverified | 2, 10 | privileged client 2, 15; limiter 26 |
| `/api/admin/artisan/deliver` · [app/api/admin/artisan/deliver/route.ts:1](../../app/api/admin/artisan/deliver/route.ts#L1) | POST:23 | Handler present, unverified | — | — |
| `/api/admin/auth` · [app/api/admin/auth/route.ts:1](../../app/api/admin/auth/route.ts#L1) | POST:5 | Handler present, unverified | — | limiter 2, 6 |
| `/api/admin/books/sync` · [app/api/admin/books/sync/route.ts:1](../../app/api/admin/books/sync/route.ts#L1) | POST:32 | Handler present, unverified | — | privileged client 39 |
| `/api/admin/bronnen` · [app/api/admin/bronnen/route.ts:1](../../app/api/admin/bronnen/route.ts#L1) | POST:18, DELETE:64 | Handler present, unverified | — | — |
| `/api/admin/content-pages` · [app/api/admin/content-pages/route.ts:1](../../app/api/admin/content-pages/route.ts#L1) | GET:29, POST:35, DELETE:91 | Handler present, unverified | 25, 30, 36, 92 | privileged client 21, 74 |
| `/api/admin/content-reports` · [app/api/admin/content-reports/route.ts:1](../../app/api/admin/content-reports/route.ts#L1) | GET:7, PATCH:15 | Handler present, unverified | — | limiter 11; RPC 21 |
| `/api/admin/curriculum` · [app/api/admin/curriculum/route.ts:1](../../app/api/admin/curriculum/route.ts#L1) | GET:13 | Handler present, unverified | — | privileged client 9, 16 |
| `/api/admin/events` · [app/api/admin/events/route.ts:1](../../app/api/admin/events/route.ts#L1) | GET:7, POST:26 | Handler present, unverified | — | — |
| `/api/admin/exam-content` · [app/api/admin/exam-content/route.ts:1](../../app/api/admin/exam-content/route.ts#L1) | GET:15, POST:31 | Handler present, unverified | — | — |
| `/api/admin/leerset-pages` · [app/api/admin/leerset-pages/route.ts:1](../../app/api/admin/leerset-pages/route.ts#L1) | GET:18, POST:40, PUT:80, DELETE:122 | Handler present, unverified | — | privileged client 27, 57, 97, 136 |
| `/api/admin/lesson-entries` · [app/api/admin/lesson-entries/route.ts:1](../../app/api/admin/lesson-entries/route.ts#L1) | GET:21, POST:43, PUT:84, DELETE:127 | Handler present, unverified | — | privileged client 30, 60, 101, 141 |
| `/api/admin/lessons` · [app/api/admin/lessons/route.ts:1](../../app/api/admin/lessons/route.ts#L1) | GET:7, POST:26 | Handler present, unverified | — | — |
| `/api/admin/secret-subjects` · [app/api/admin/secret-subjects/route.ts:1](../../app/api/admin/secret-subjects/route.ts#L1) | GET:7, POST:26 | Handler present, unverified | — | — |
| `/api/admin/study-sets` · [app/api/admin/study-sets/route.ts:1](../../app/api/admin/study-sets/route.ts#L1) | GET:7, POST:26 | Handler present, unverified | — | — |
| `/api/admin/subjects` · [app/api/admin/subjects/route.ts:1](../../app/api/admin/subjects/route.ts#L1) | GET:7, POST:26 | Handler present, unverified | — | — |
| `/api/agenda/admin-events` · [app/api/agenda/admin-events/route.ts:1](../../app/api/agenda/admin-events/route.ts#L1) | GET:8 | Handler present, unverified | — | — |
| `/api/analytics/dashboard` · [app/api/analytics/dashboard/route.ts:1](../../app/api/analytics/dashboard/route.ts#L1) | GET:17 | Handler present, unverified | 23 | privileged client 35; limiter 44 |
| `/api/analytics/track` · [app/api/analytics/track/route.ts:1](../../app/api/analytics/track/route.ts#L1) | POST:4 | Handler present, unverified | — | — |
| `/api/artisan/webhook` · [app/api/artisan/webhook/route.ts:1](../../app/api/artisan/webhook/route.ts#L1) | POST:18 | Handler present, unverified | 7, 19, 23 | — |
| `/api/billing/checkout` · [app/api/billing/checkout/route.ts:1](../../app/api/billing/checkout/route.ts#L1) | POST:12 | Handler present, unverified | 2, 13 | — |
| `/api/billing/portal` · [app/api/billing/portal/route.ts:1](../../app/api/billing/portal/route.ts#L1) | POST:10 | Handler present, unverified | 2, 11 | — |
| `/api/billing/status` · [app/api/billing/status/route.ts:1](../../app/api/billing/status/route.ts#L1) | GET:10 | Handler present, unverified | 2, 11 | — |
| `/api/billing/webhook` · [app/api/billing/webhook/route.ts:1](../../app/api/billing/webhook/route.ts#L1) | POST:89 | Handler present, unverified | 2, 93 | privileged client 3, 98 |
| `/api/book-learning-sets/[slug]` · [app/api/book-learning-sets/[slug]/route.ts:1](../../app/api/book-learning-sets/%5Bslug%5D/route.ts#L1) | GET:5 | Handler present, unverified | — | — |
| `/api/books` · [app/api/books/route.ts:1](../../app/api/books/route.ts#L1) | GET:11 | Handler present, unverified | — | limiter 42 |
| `/api/buttons/[id]` · [app/api/buttons/[id]/route.ts:1](../../app/api/buttons/%5Bid%5D/route.ts#L1) | DELETE:8 | Handler present, unverified | 17 | — |
| `/api/buttons` · [app/api/buttons/route.ts:1](../../app/api/buttons/route.ts#L1) | GET:9, POST:57 | Handler present, unverified | 81 | — |
| `/api/calendar/[id]` · [app/api/calendar/[id]/route.ts:1](../../app/api/calendar/%5Bid%5D/route.ts#L1) | GET:22, PUT:33, DELETE:56 | Handler present, unverified | — | — |
| `/api/calendar` · [app/api/calendar/route.ts:1](../../app/api/calendar/route.ts#L1) | GET:5, POST:39 | Handler present, unverified | — | limiter 21 |
| `/api/catalog/[slug]` · [app/api/catalog/[slug]/route.ts:1](../../app/api/catalog/%5Bslug%5D/route.ts#L1) | GET:8 | Handler present, unverified | — | — |
| `/api/catalog/search` · [app/api/catalog/search/route.ts:1](../../app/api/catalog/search/route.ts#L1) | GET:36 | Handler present, unverified | — | limiter 65, 66 |
| `/api/catalog/study-set/[id]` · [app/api/catalog/study-set/[id]/route.ts:1](../../app/api/catalog/study-set/%5Bid%5D/route.ts#L1) | GET:7 | Handler present, unverified | — | — |
| `/api/check-local-content` · [app/api/check-local-content/route.ts:1](../../app/api/check-local-content/route.ts#L1) | GET:5 | Handler present, unverified | — | — |
| `/api/content/page/[page]/raw` · [app/api/content/page/[page]/raw/route.ts:1](../../app/api/content/page/%5Bpage%5D/raw/route.ts#L1) | GET:10 | Handler present, unverified | — | — |
| `/api/content/page/[page]` · [app/api/content/page/[page]/route.ts:1](../../app/api/content/page/%5Bpage%5D/route.ts#L1) | GET:10 | Handler present, unverified | — | — |
| `/api/content/page/[page]/txt` · [app/api/content/page/[page]/txt/route.ts:1](../../app/api/content/page/%5Bpage%5D/txt/route.ts#L1) | GET:10 | Handler present, unverified | — | — |
| `/api/content/subjects/[subjectId]` · [app/api/content/subjects/[subjectId]/route.ts:1](../../app/api/content/subjects/%5BsubjectId%5D/route.ts#L1) | GET:4 | Handler present, unverified | — | — |
| `/api/content/visual/[pageId]/[visualTag]` · [app/api/content/visual/[pageId]/[visualTag]/route.ts:1](../../app/api/content/visual/%5BpageId%5D/%5BvisualTag%5D/route.ts#L1) | GET:5 | Handler present, unverified | — | — |
| `/api/content-pages` · [app/api/content-pages/route.ts:1](../../app/api/content-pages/route.ts#L1) | GET:6 | Handler present, unverified | — | — |
| `/api/content-reports` · [app/api/content-reports/route.ts:1](../../app/api/content-reports/route.ts#L1) | POST:12 | Handler present, unverified | 3, 13 | privileged client 17 |
| `/api/debug-env` · [app/api/debug-env/route.ts:1](../../app/api/debug-env/route.ts#L1) | GET:16 | Review placeholder signal | — | placeholder 45; privileged client 19 |
| `/api/decks/rate` · [app/api/decks/rate/route.ts:1](../../app/api/decks/rate/route.ts#L1) | POST:4 | Handler present, unverified | 7 | — |
| `/api/economy` · [app/api/economy/route.ts:1](../../app/api/economy/route.ts#L1) | POST:7 | Handler present, unverified | 2, 8 | privileged client 2, 10; RPC 40 |
| `/api/errors` · [app/api/errors/route.ts:1](../../app/api/errors/route.ts#L1) | POST:6 | Handler present, unverified | — | privileged client 12; limiter 2, 7 |
| `/api/examweek` · [app/api/examweek/route.ts:1](../../app/api/examweek/route.ts#L1) | GET:6 | Handler present, unverified | — | — |
| `/api/examweek-study-set/[id]` · [app/api/examweek-study-set/[id]/route.ts:1](../../app/api/examweek-study-set/%5Bid%5D/route.ts#L1) | GET:6 | Handler present, unverified | — | — |
| `/api/game-questions` · [app/api/game-questions/route.ts:1](../../app/api/game-questions/route.ts#L1) | POST:8 | Handler present, unverified | 2, 9 | privileged client 2, 11; limiter 28; RPC 51 |
| `/api/game-scores` · [app/api/game-scores/route.ts:1](../../app/api/game-scores/route.ts#L1) | GET:9, POST:20 | Handler present, unverified | 2, 10, 21 | privileged client 2, 12, 23; limiter 15; RPC 44 |
| `/api/game-sets` · [app/api/game-sets/route.ts:1](../../app/api/game-sets/route.ts#L1) | GET:5 | Handler present, unverified | 2, 6 | privileged client 2, 8; limiter 11 |
| `/api/health` · [app/api/health/route.ts:1](../../app/api/health/route.ts#L1) | GET:5 | Handler present, unverified | — | — |
| `/api/homework/streaks` · [app/api/homework/streaks/route.ts:1](../../app/api/homework/streaks/route.ts#L1) | GET:10 | Handler present, unverified | 2, 11 | privileged client 2, 16; limiter 25 |
| `/api/llm/[page]` · [app/api/llm/[page]/route.ts:1](../../app/api/llm/%5Bpage%5D/route.ts#L1) | GET:36 | Handler present, unverified | — | limiter 2, 37 |
| `/api/lobbies` · [app/api/lobbies/route.ts:1](../../app/api/lobbies/route.ts#L1) | GET:12, POST:37 | Handler present, unverified | 3, 13, 38 | privileged client 3, 15, 40; limiter 5, 24, 58, 69; RPC 91 |
| `/api/progress` · [app/api/progress/route.ts:1](../../app/api/progress/route.ts#L1) | POST:18 | Handler present, unverified | 24, 26, 32 | privileged client 6 |
| `/api/public-content/[...path]` · [app/api/public-content/[...path]/route.ts:1](../../app/api/public-content/%5B...path%5D/route.ts#L1) | GET:9 | Handler present, unverified | — | — |
| `/api/research/[slug]` · [app/api/research/[slug]/route.ts:1](../../app/api/research/%5Bslug%5D/route.ts#L1) | GET:7 | Handler present, unverified | — | — |
| `/api/research` · [app/api/research/route.ts:1](../../app/api/research/route.ts#L1) | GET:7 | Handler present, unverified | — | — |
| `/api/subjects` · [app/api/subjects/route.ts:1](../../app/api/subjects/route.ts#L1) | GET:7 | Handler present, unverified | — | — |
| `/api/usage` · [app/api/usage/route.ts:1](../../app/api/usage/route.ts#L1) | GET:11 | Handler present, unverified | 2, 12 | privileged client 2, 17 |
| `/api/users/preferences` · [app/api/users/preferences/route.ts:1](../../app/api/users/preferences/route.ts#L1) | PUT:4 | Handler present, unverified | — | — |
