# Launch and growth plan

## Release sequence

| Priority | Work | Owner and effort estimate |
|---|---|---|
| P0 | Rotate historical secrets, validate all tenant boundaries and production configuration | Security and backend, 3–10 engineering days plus external review |
| P0 | Verify migrations, backups, restore, deletion and recovery in staging | Backend and operations, 3–7 days |
| P0 | Test signup through review and logout on real devices, including cache isolation | QA and frontend, 4–8 days |
| P1 | Deliver grounded source generation, import preview, failure recovery and daily plan | Product and engineering, 4–8 weeks |
| P1 | Add operational monitoring, accessibility fixes and bilingual quality checks | Engineering and QA, 2–5 weeks |
| P1 | Pilot course sharing and moderation with selected cohorts | Product and operations, 2–4 weeks |
| P2 | Expand native/offline support, professional workspaces and paid plans after validation | Cross-functional, 2–4 months or more |

Estimates are rough person-time ranges for planning. Dependencies, staffing and external reviews can change elapsed time. Release gates apply regardless of the calendar.

## First market

Start with Dutch higher-education learners preparing for a specific exam. Recruit two or three course cohorts through willing tutors and student associations. Offer an English experience to bilingual participants. Run a separate small pilot with professionals studying for a certification around work. Do not mix the segments when interpreting results. Expand to additional languages after local support, content quality and legal review.

## Acquisition

- Ask participants to demonstrate their actual workflow and recruit through opt-in campus ambassadors. Give ambassadors disclosure guidance and track attributable activation.
- Publish short, honest demonstrations using licensed or synthetic material. Test TikTok and other short video channels with a single task per clip.
- Participate in relevant communities with permission and helpful examples. Avoid unsolicited promotion and follow community rules.
- Share permissioned study sets through course links. Show a preview and useful sample before signup. Ask for explicit consent before publishing.
- Test search pages for specific study tasks. Build a catalog only with reviewed, rights-cleared content. Track quality and freshness.

## Measurement

Define activation as a new user completing a first meaningful practice session within 24 hours. Track source import success, time to first answer, draft edit rate, review completion, return to practice on days 7 and 30, paid conversion and support incidents. Segment by cohort, language, device and acquisition channel. Count meaningful study actions rather than page views. Define retention as the share of activated users with a qualifying action on the specified day, and report cohort sizes.

Proposed pilot gates are at least 60% activation among invited signups, 30% day-7 retention among activated users, and 20% day-30 retention. These are hypotheses, not industry benchmarks. Require at least 100 activated learners per segment before treating directional results as stable. Interview non-returners and examine learning quality and accessibility alongside retention. Pause acquisition if errors or privacy incidents increase.

## Market sizing and economics

[Eurostat](https://ec.europa.eu/eurostat/statistics-explained/SEPDF/cache/1152.pdf) reports approximately 19.1 million EU tertiary students in 2024. This is a population ceiling, not the addressable paying market. Secondary students and employed learners need separate estimates with non-overlapping populations. For a serviceable market, filter by country, language, study need, reach and willingness to pay. For obtainable market, multiply reachable learners by measured activation and retention.

For illustration only, 100,000 reachable learners × 10% signup × 60% activation × 30% day-7 retention gives 1,800 day-7 retained learners. Replace assumptions with measured funnel data. Estimate contribution per active user from revenue less AI inference, storage, email, payment fees and support. Track cost per successful generation and acquisition cost per retained learner.

## Pricing

Honor the existing free-launch plan and communicate future limits clearly. [Pricing plan](../PRICING_AND_LAUNCH.md) and [plan definitions](../../lib/plans.ts#L16) provide starting hypotheses. Keep core study and accessibility usable for free. Test paid value around higher generation quotas, advanced planning and professional workspace needs. Avoid charging to recover lost streaks or restricting basic export. Model gross margin by usage percentile before activating billing. Test cancellation, refunds and taxes before any payment launch.

## Decision cadence

Review the funnel weekly with qualitative interviews. Run one clearly defined experiment at a time with a primary metric and safety guardrails. If activation is low, fix the first session. If retention is low, investigate usefulness and scheduling. If acquisition is expensive, narrow the segment or improve referral value. Expand spend only after repeatable retention and acceptable unit economics.
