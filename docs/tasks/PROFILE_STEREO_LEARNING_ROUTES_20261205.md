# ЕГЭ профиль · карта маршрутов стереометрии второй части

## Identity
- Task: PROFILE_STEREO_LEARNING_ROUTES_20261205
- Owner: repository owner
- Date: 2026-12-05
- Base branch: main
- Base SHA: 58f02857157de98a0322d472b901c87c0718896c
- Planned branch: feat/profile-stereo-learning-routes-20261205
- Review level: MEDIUM
- ADR: none; no new architectural or storage contract.

## Goal
Give a pupil a visible path from a spatial diagram and prerequisite skills to a written solution of an entire second-part stereometry problem. Connect existing resources rather than invent a duplicate course.

## Context and evidence
- exam-map.js identifies stereometry as official №14 in the repository's 2027 map (legacy internal key 15).
- content-geometry.js contains six lesson IDs, six author-written conditions each; first three guided, last three independent.
- Existing spatial literacy, sections-from-zero, Atanasyan, first-part geometry and vectors, and the old stereometry collection are available. Existing progress is stored by task ID; written proof is teacher-reviewed.
- The map is a learning sequence, not an exhaustive enumeration of exam types.

## Approved scope
- A visible map on the current second-part stereometry topic, six short non-credit diagnostic items, remediation links and direct links to current guided/independent conditions.
- Show existing answer progress and recommend an unseen independent condition. Distinguish a numerical answer from proof readiness.
- Add per-lesson correction links and a link back to the route; connect existing Atanasyan and sections resources without changing their content.
- Out of scope: changing problem mathematics, existing task IDs/state schema, automatic proof credit, board/server contracts, new exam numbering, merge or publication without applicable validation.

## Acceptance criteria
- Six route cards correspond exactly to existing lesson IDs; foundation links are existing resources.
- Diagnosis handles unanswered items separately, explains errors and links to the relevant lesson; it never writes credit or changes task state.
- Guided and independent links select different conditions; saved progress is respected; if no fresh condition exists, show repetition rather than implying a new task.
- Each stereometry lesson links to targeted preparation and the map. Other topics are unchanged.
- Keyboard-accessible native radio inputs and live feedback; readable at mobile widths; no mandatory prerequisite locking.
- Existing proof status semantics and storage remain unchanged.

## Checks and gates
- Targeted regression in tools/profile-part2-engine.test.cjs: all six routes, diagnostic answers, no storage credit, exact task links, back link, no leakage to other topic.
- Existing part-two engine, FIPI mapping, offline download and browser gates; exact-base/head check before publication.
- The current chat uses the GitHub connector; native browser, full local git diff/check and local gates are not available here. Draft PR only until required checks are observed.

## Review plan
MEDIUM: bounded addition to the existing app. Self-review of first moves and diagnostic mathematics; external Fable consultation not requested for this task and not performed. Independent written proofs still require teacher review. Native visual/real-pupil review outstanding.

## Risk and rollback
Risk: incorrect deep link, crowded navigation, or confusing diagnostic with credit. Existing routes remain available; no writes to task state. Revert this PR to roll back.

## Permissions
Current owner request grants start of this bounded development. Branch, implementation, push and Draft PR allowed. Standing release authorization applies only after applicable checks. No force or branch-protection bypass.

## Execution record
Branch created from specified base. Local browser tests not run; see draft PR for exact head and CI status.
