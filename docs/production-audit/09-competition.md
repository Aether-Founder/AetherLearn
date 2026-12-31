# Competitive assessment

Research date 2026-12-30. Product descriptions below summarize public vendor documentation. Availability, limits and pricing vary by plan, region and device. Claims are not independent performance tests. Recheck before publishing comparisons.

| Platform | Established workflow | What AetherLearn should learn |
|---|---|---|
| [Quizlet](https://help.quizlet.com/hc/en-us/articles/360030841732-Studying-on-Quizlet) | Flashcards, adaptive Learn, tests and matching. Some modes have subscription limits. | Make the first session simple and provide a clear free allowance. Compete on continuity and source quality. |
| [Anki](https://docs.ankiweb.net/manual/deck-options) | Flexible decks, active recall and optional FSRS alongside legacy scheduling. [Anki manual](https://docs.ankiweb.net/manual/background) describes add-ons and cross-platform use. | Respect existing decks and review history. Test import fidelity and make scheduling transparent. |
| [Knowt](https://knowt.com/flashcards) | AI cards from notes and PDFs, learn mode, practice tests, matching and spaced repetition. | Treat fast generation and useful free practice as baseline expectations. |
| [Gizmo](https://help.gizmo.ai/en/articles/14472668-how-does-gizmo-work) | Content to cards, spaced practice, tutor and live multiplayer quizzes. | Games and live rooms already exist in the market. Make them optional and connect results to learning. |
| [StudyFetch](https://www.studyfetch.com/support) | Uploads and recordings into cards, tests, recaps and tutor explanations with source citations. | Show evidence beside generated answers and offer a dependable processing experience. |
| [RemNote](https://www.remnote.com/feature/spaced-repetition) | Notes with embedded cards, FSRS or SM-2, exam scheduling and Anki import. [AI tools](https://www.remnote.com/feature/ai-study-tool) add generation. | Link cards to their notes and offer exam-aware planning. FSRS alone is insufficient differentiation. |
| [Turbo AI, formerly TurboLearn](https://www.turbo.ai/) | Notes, quizzes, activities and podcasts with web and mobile access. The [student page](https://www.turbo.ai/for-students) describes shared notes. | Make capture fast and the editor usable. Validate transcription quality before investing in audio. |
| [NotebookLM / Gemini Notebook](https://support.google.com/gemininotebook/answer/16958963) | Source-based notebooks and generated quizzes and cards. [Google help](https://support.google.com/gemini/answer/16972047?hl=en) describes notebook integration. | Provide traceable source answers and useful practice from multiple sources. Verify current naming and availability in each market. |
| [Coconote](https://coconote.app/) | AI notes, transcripts, study materials, games and chat. | Capture and review should feel like one workflow. Obtain permission for recordings. |
| [Mindgrasp](https://www.mindgrasp.ai/ai-study-tools) | Notes, quizzes, flashcards, study guides and practice tests from materials. | Offer focused practice with explanations and topic selection. |
| [Duolingo](https://blog.duolingo.com/improving-the-streak/) | Short lessons, goals and streaks. [Its motivation guide](https://blog.duolingo.com/sticking-with-it-tips-for-staying-motivated/) describes leagues and friends. | Borrow manageable goals and friendly progress. Avoid pressure, loss aversion and excessive notifications. |

## Capability matrix

Here, **documented** means the vendor describes the capability. A dash means not assessed or not central to the reviewed documentation, and does not establish absence. AetherLearn entries reflect local code and status notes, with deployment unverified.

| Platform | Cards | Spaced review | Source AI | Practice tests | Live study | Notes |
|---|---|---|---|---|---|---|
| AetherLearn | Code | FSRS code | Daemon pipeline, live unverified | Quiz code | Lobby code, live unverified | Code |
| Quizlet | Documented | Adaptive Learn | AI tests | Documented | Sharing | — |
| Anki | Documented | FSRS / SM-2 | — | — | — | — |
| Knowt | Documented | Documented | Documented | Documented | — | Documented |
| Gizmo | Documented | Documented | Documented | Quizzing | Documented | Documented |
| StudyFetch | Documented | — | Documented | Documented | — | Documented |
| RemNote | Documented | FSRS / SM-2 | Documented | Quizzing | — | Documented |
| Turbo AI | Documented | — | Documented | Quizzing | Shared notes | Documented |
| NotebookLM | Documented | — | Documented | Quizzing | — | Documented |
| Coconote | Documented | — | Documented | Documented | — | Documented |
| Mindgrasp | Documented | — | Documented | Documented | — | Documented |
| Duolingo | — | Practice routines | — | Lessons | Friends / leagues | — |

## Switching and product positioning

Avoid unsupported claims of superiority. Test whether a learner can import an existing deck, generate cited questions from their own material, and resume a useful five-minute session. Compare completion time, factual accuracy, edit effort and next-week return against the learner's current tool. Ask users what they would miss before encouraging a switch.

## Mobile and offline

[Quizlet](https://help.quizlet.com/hc/en-ca/articles/360030565412-Studying-offline-with-Quizlet-mobile-apps) documents offline sets and progress sync on iOS and Android. [Anki](https://apps.ankiweb.net/) lists desktop, official iOS and community Android clients. [RemNote](https://help.remnote.com/en/articles/6752029-offline-mode) documents offline editing and review synchronization, with media limitations. [Turbo AI](https://www.turbo.ai/for-students) describes offline listening. These capabilities are vendor descriptions and were not device-tested.

AetherLearn has a [service worker](../../public/sw.js#L70) and a [mobile workspace](../../aether-mobile/package.json), but native release readiness and offline synchronization were unverified. The [status board](../STATUS_BOARD.md#L130) defers native iOS and offline work. Verify current app-store availability and plan restrictions for every competitor during each release review.
