# Live Math — individual games release

- Date: 2026-12-09
- Owner approval: direct request to adapt for one learner and publish, with classical trainers preserved. Standing publication authorization: docs/OWNER_RELEASE_AUTHORIZATION.md.
- Base branch: main
- Base SHA: f67a8c423c55d9e54e4c2061d6e590068758127b
- Branch: feat/live-math-solo-20261209
- Review: MEDIUM (isolated static HTML, no platform/server/auth contract or existing route changes); related #1004.

## Scope
New standalone directory learning/live-math/ with an index for 27 existing games (six converted from team play to individual play) plus a 15-stage proportions/percent expedition. Retain all current published pages and all existing storage keys. Solo adaptations use new keys. No public student details, no student-cabinet changes in this repository, no backend or bridge changes, no new dependencies. Existing five standalone game lab files reused as provided. Existing team originals remain in the offline collection.

## Tests and checks
Local Chromium set_content testing on exact HTML: 15/15 proportions answers, wrong answer, hint, decimal comma, simulated storage restore, mobile width; 48/48 mathematical turns in solo expeditions including both difficulty levels, city placements and detective code; 24/24 moves in solo missions including water, map, mosaic, single actor. All nine pages initial render without page errors; eight relative catalog links resolve locally. 21 already-solo games carried unchanged; only initial render rechecked this session. Direct local/localhost navigation blocked by test environment; localStorage simulated, not actual browser persistence. Source identity checked against locally tested files after trim of trailing whitespace (FNV-1a UTF-16). Actual repository-wide CI, exact changed-file set, deployment and live HTTP verification pending until PR gates. No external review performed under standing owner policy. No real student pilot or server sync claimed.

## Risk/rollback
Static standalone experiment. Revert this additive commit if needed. No existing URL changes or storage migrations. No student names or personal links. Cabinet assignment requires authorized administrative session outside this repository.

## Navigation CI correction
First candidate failed 4 shards of public-home coverage because all nine learning pages lacked the required direct same-tab home anchor. Added exactly one `data-mathexam-home-link` per page with the canonical absolute homepage URL, `_self`, minimum 44px touch height, plus a link back to the game index on the eight game pages. The old offline-only status on game lab 2 is corrected for the public copy. Compared every inline script before and after the edit: unchanged. Static checks of anchors and navigation targets passed on nine pages; new full CI and browser layout checks pending. No existing public pages or test files changed. No claim of publication or board/cabinet integration.
