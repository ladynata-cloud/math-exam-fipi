# Ten search entrances to the existing Atanasyan course

## Identity and goal

- Owner — MathExam site owner, 2026-12-31. Branch `seo/atanasyan-ten-lessons-20261231` from `main` at `e3e5f42424a3c78ea2343ed58a2eb0189d4cf1b0`.
- MEDIUM for bounded changes to a shared generator and its downloadable output. No new architecture, issue or ADR.
- Help pupils recognise their topic in search, in the course list and after opening a lesson. Keep the full curriculum regardless of demand.

## Evidence and scope

The baseline has 63 lesson pages, topic names often expressed as discovery prompts, and no individual meta descriptions on the selected lessons. Chapter VII replaces the initial heading at runtime. The course list searches visible text. The latest successful Pages build at intake was 52929377397, beyond the previous project status entry.

Russian suggestions common to Google and Yandex on 31 December guide editorial selection. Five area queries, three theorem proofs, angle sum and scalar product are candidates for this first pass. Suggestions are not comparable monthly search counts. Every point stays in the course.

Change only the ten entries in the generator's lesson search data, their existing HTML, corresponding course cards, the precise school route assertion and targeted checks, navigator bindings and the regenerated geometry download. Keep URLs, canonical tags, all units, prerequisites, chapter order, exercises, proof steps, progress keys, offline links and the other 53 lessons intact. No new landing pages, analytics or changes to other courses.

## Acceptance and review

- Titles, descriptions, one useful h1 and relevant links work in static HTML. Topic remains clear after scripts load. Each card can be found by subject. No first-screen solution.
- Design — in grades 7–9 the existing movable diagram and prediction remain the first activity. A teacher can share the clean triangle-area demo and slide the vertex parallel to the base to show that moving the foot of the altitude outside preserves area. Reload for replay. Check narrow and wide screens, before and after interaction.
- Learning — pupils try the investigation, then may open a separate worked example to check the choice of height, side or angle. Retain existing independent tasks and assessments. Check examples mathematically and check that no progress is awarded for opening a note. Actual learning gains need learner observation.
- No new trainer or substantial change to pedagogy or interaction. No external consultation or audit performed or required by the [owner policy](../OWNER_RELEASE_AUTHORIZATION.md). Keep any handoff free of private data.
- Gate `ATANASYAN_TEN_SEARCH_PASS` requires reproducible generation, lesson and curriculum checks, SEO and sitemap checks, browser review, offline and navigator parity and applicable PR checks. Record results, exact commits, remaining limits and release evidence in the PR and handoff.

## Risk, rollback and permission

Watch for heading loss after hydration, narrow-screen overflow and archive drift. Revert the scoped PR and verify the previous build if necessary. No persisted data migration. Owner START in this conversation covers this task. Branch, commits, push, draft PR, controlled squash after exact head/base and checks, deployment and production verification follow the standing owner authorization linked above.
