# MathExam task specification

## Identity

- Task: Independent OGE geometry repeat and exact EGE Base foundation return
- Owner: Наталья Михайловна Алябьева
- Date: 2026-12-23
- Base branch: `main`
- Base SHA: `d6cc7c76c0c99439dbdc4828fe9dbaf0e8e3ea11`
- Planned branch: `courses/oge-geometry-transfer-20261223`
- Review level: `HIGH`
- Related issue or ADR: ADR 0003 and ADR 0012
- ADR status, if applicable: `Accepted`

## Goal

After using a hint or solution in an OGE geometry overview card, the learner receives a genuinely new problem on the same skill with different data or a different drawing. Errors in the EGE Base fraction and volume-unit tasks lead to one concrete action in the mathematical foundation course and then back to the same saved step. Neither detour may inherit or create false credit.

## Context and evidence

- The previous release added six parallel examples for the foundation and tasks 6–14.
- There are 32 overview cards in topics 15–19 and 23–25.
- Ten of those cards have a dedicated `retry-*` task. The others currently fall back to a workshop when one happens to share a skill, and three have no linked continuation.
- The fixed OGE book edition and its addresses are governed by accepted ADR 0012 and are not changed by this task.

## Approved scope

### In scope

- Add a dedicated same-skill repeat for every geometry overview card that lacks one.
- Use changed data or a changed drawing and provide contextual hints and full explanations.
- Add mathematical, interaction, narrow-screen, keyboard, return, and false-credit checks.
- Connect EGE Base fraction division and cubic-unit errors to exact foundation tasks with a safe same-step return.
- Regenerate and release the OGE skills page after all applicable checks pass.

### Out of scope

- Changes to the exam, books, boards, personal cabinets, or full trainers.
- Redesign of the existing geometry lessons.
- Changes to unrelated courses or Soviet textbook work.

### Files or areas that must not change

- `oge/book/`
- exam pages
- board and cabinet code
- unrelated course files

## Acceptance criteria

- [ ] All 32 target overview cards have a dedicated repeat on the same skill.
- [ ] Every added repeat has different data or a different drawing from its source.
- [ ] Every added answer and option set is independently verified.
- [ ] Help on the source does not count as independent success on the repeat.
- [ ] The repeat opens with an empty answer and no inherited feedback.
- [ ] Return restores the exact source card and its result.
- [ ] The route works at 320 px, 390 px, desktop width, and by keyboard.
- [ ] Fixed book addresses and generated artefacts remain valid.
- [ ] Fraction and cubic-unit detours return to the exact EGE Base task, seed, step, and draft.
- [ ] The detour does not create independent EGE Base credit.

## Checks and gates

- Required tests: geometry data validator, browser interaction validator, complete OGE skills validation suite
- Required static checks: generated-file consistency, repository scope check, fixed-book integrity
- Manual checks: published route at narrow width and keyboard-only error, hint, repeat, return
- Final gate marker: release report with exact base and head SHAs
- Checks intentionally not run and why: real-pupil study is outside this release window

## Review plan

- Review-level rationale: substantial learning-sequence work across eight geometry topics and many drawings
- Trainer design consultation applicable: no. This extends an already accepted interaction pattern and adds no new trainer archetype.
- Before implementation: repository code and current production behavior reviewed on 2026-12-23. External consultation not run.
- Ready-result review: independent mathematical verification, browser validation, and live acceptance evidence
- External review required: no under the standing owner policy
- Sanitized handoff constraints: no pupil data and no personal cabinet state

## Risk and rollback

- Main risks: an incorrect geometry answer, an ambiguous drawing, inherited helped credit, or an inaccessible mobile control
- Rollback plan: revert the single release commit and republish the previous generated page
- Data or compatibility considerations: preserve existing progress keys and source task IDs

## Permissions

- `START` granted by owner in the current task conversation: yes
- Branch creation allowed: yes
- Local commits allowed: yes
- Push allowed: yes
- Draft PR allowed: yes
- Release authorization: standing owner policy for requested work
- Merge allowed: **yes after applicable checks under that policy**
- Auto-merge: prefer controlled squash-merge after exact-base/head verification
- Deployment allowed: **yes for the approved task after checks, then verify live**

## Execution record

- Actual branch: `courses/oge-geometry-transfer-20261223`
- Actual base SHA: `ce246f8c3add42effd99fc6793f24b91d55af417`
- Actual head SHA: recorded in the release PR and final report
- PR: pending
- Commits: pending
- Tests passed: generated-file consistency; all 32 geometry retry data and independent arithmetic checks; all 32 complete error → hint → helped source → clean independent repeat → return routes at 320, 390-keyboard, and 1280 px; complete OGE data, series, UI, answer-format, geometry, written-practice, navigation, and expansion suites; all 113 EGE Base task-first and remediation paths; 78,448 concrete-hint states; 79 practice models; 6,800 generated practice tasks; virtual-student same-step return and false-credit checks; repository scope and diff checks
- Tests failed: the fixed-book verifier reports the pre-existing `division-append-zeros.html` manifest size mismatch on a detached clean worktree at the same `ce246f8` main; this branch has no diff under `book/`, `books/`, or `b/`
- Tests not run: real-pupil study and external reviewer consultation; neither is required for this release
- Scope deviations: none

## Required handoff

```text
EXECUTIVE STATUS

Task: Independent geometry repeat after help in OGE skills 15–19 and 23–25
PR: pending
Base: ce246f8c3add42effd99fc6793f24b91d55af417
Head: recorded in the release PR and final report
Gate: all task-specific mathematical, browser, accessibility, return, generated-file, scope, and false-credit gates passed
Tests: 32/32 geometry routes at 320, 390-keyboard, and 1280 px; complete OGE regression; 113/113 EGE Base paths and virtual learner return
Failures: fixed-book integrity verifier has the same old manifest mismatch on clean main; no book file changed in this branch
Not run: real-pupil study and optional external consultation
Scope deviations: none
Recommendation: publish after repository CI confirms the same gates
Next user decision: none if all gates pass
```
