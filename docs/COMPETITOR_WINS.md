# Competitor Analysis — How AetherLearn Wins (PLANNING)

> Strategy notes for the blueprint in `docs/UX_BLUEPRINT.md`. Each "defeat"
> maps to a concrete product decision we must implement.

| Competitor | Their edge | Their weakness | How we win (to implement) |
|---|---|---|---|
| **MyTutor.nl** | All-in-one exam platform: summaries, concept lists, video, podcasts, notes, flashcards, mini-games, AI planner, old exams. €24.95 one-time per exam year. | Only final-year VMBO/HAVO/VWO. Zero value for lower years, university, professionals. Users churn after exams. | **Lifelong ecosystem**: lower secondary + exam years + HBO/uni + working professionals (non-fiction/business chapters) at **€4.99/mo** — retention measured in years, not exam seasons. Needs: professional mode content (non-fiction book chapters) + chapter summaries for work topics. |
| **Toetsklaar B.V.** | Exam-week urgency, timers. €3.99/week or €59.99/yr. | Expensive weekly pricing (~€16–32/mo), panic-driven, high churn after test week. | **4–6x cheaper + habit-forming**: €4.99/mo (or €3.33/mo yearly) removes cancel-pressure; daily streaks + tycoon-style games (Knowledge Kitchen) keep year-round activity. Needs: streaks visible in header + at least one "idle game" loop. |
| **Knowt** | Great AI note→flashcard, free Quizlet import. | Heavy free-tier AI limits, no arcade/multiplayer games, no chapter-by-chapter book summaries, no professional focus. | **Zero-upload book search + games**: search any textbook/non-fiction title or ISBN → instant chapter facts/summaries, no PDF upload needed; plus addictive games. Needs: ISBN/title catalog search returning chapter JSON (content pipeline). |
| **StudyFetch** | Strong AI tutor (Spark.E) + interactive games for college. | Cluttered overwhelming UI, too many menus/buttons; $10–20/mo. | **Minimalist 15-second UX**: 4-button nav, large tap targets, half the price. Needs: strict UI restraint — no feature may add a 5th nav item or modal without approval. |
| **StudyGo / Quizlet** | Huge user-generated content libraries, familiar UX. | Messy/error-prone user sets, aggressive mid-session paywall pop-ups, forced subject-package setup. | **Clean curated catalog + no paywall interruptions**: ISBN/title search returns verified chapter JSON; payments only at plan level, never mid-session. Needs: content quality pipeline + hard rule: zero upsell modals during study/game sessions. |

## Cross-cutting implications

1. **Catalog coverage beats features**: Knowt/MyTutor wins come from content.
   Priority: ISBN/title → chapter JSON pipeline for Dutch secondary + HBO +
   professional non-fiction.
2. **Games are the retention moat**: streaks + coins + arcade roster is the
   anti-churn layer Toetsklaar lacks.
3. **Price umbrella**: €4.99/mo undercuts every competitor; free-until-2027
   launch maximizes the install base before paywall.
