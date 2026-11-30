# Lesson practice: LCM and common denominators — 2026-11-30

## Scope

- Owner requested homework, a trainer based on the lesson, and publication on MathExam; main-page placement is not required.
- Base: main `a7a307f3a83b8547b0f7654740a5dba53910e3c2`; branch: `lesson/fraction-lcm-20261130`.
- Review level: MEDIUM (isolated guided practice, no change to shared runtime).
- Add one anonymous, direct-link, noindex page at `trainers/lesson-practice/fraction-lcm-01.html`.
- Twelve guided exercises: LCM, additional multipliers, new numerators, comparison, addition, subtraction, reduction; twelve separate printable homework exercises. Data arrays are separated from the reusable arithmetic/rendering functions.
- No pupil name, personal data, AI/network calls, cabinet or board integration, local-storage writes, or changes to other lessons, homepage, sitemap or existing URLs.

## Acceptance and checks

- Exact browser-tested HTML blob: `3890ad7ec062db94ef8dd243308eb0b9724071e9`.
- Python/Chromium local run: all twelve exercises through completion at 320, 390 and 1280 px; wrong non-minimal LCM, open/close hints, keyboard Enter and button, equivalent unreduced result, progress tally, restart and homework list verified; no page errors or horizontal overflow. The environment blocks file:// navigation, so exact HTML was loaded with page.set_content. No live pupil or board test performed.
- Homework answers independently calculated using Python Fraction and math.lcm.
- Review: self-review of learning sequence and exact integer arithmetic; external consultation not requested and not run.
- CI: check applicable PR gates on exact head; merge only after successful checks and fresh base verification.
- Rollback: revert the isolated addition; no saved learner state to migrate.
- Publication authorized by current user request and docs/OWNER_RELEASE_AUTHORIZATION.md. No additional spending or background development authorized.
