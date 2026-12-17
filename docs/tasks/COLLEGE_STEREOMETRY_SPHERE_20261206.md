# Lesson 9 — sphere and ball (2026-12-06)

Owner request: publish the prepared autonomous interactive lesson and add it to the existing college stereometry course.

Review level: MEDIUM. Existing static trainer pattern, no new architecture, backend, account data, or dependencies.

## Scope
- Add the prepared HTML lesson at `trainers/college-stereometry/sphere/index.html`: 6 independent research/practice modules, 24 questions, hints, explicit navigation and local progress.
- Add lesson 9 to the existing `trainers/college-stereometry/index.html` catalog, update the count and latest card, add return navigation and canonical URL.
- Preserve lessons 1–8, existing URLs and all other courses. No student names in public materials, no changes to personal cabinets.
- Board synchronization is out of scope for this release. This is a standalone lesson.

## Acceptance and gates
- Review all 24 answer keys, check all sections, right-angle markers and mathematical statements.
- Verify wrong/right answers, hints, section switching, mobile layout, local progress, and catalog round trip in a browser. Run applicable repository CI on the exact candidate. Record not-run checks separately.
- Publish only after applicable gates and exact base/head verification under [standing owner authorization](../OWNER_RELEASE_AUTHORIZATION.md). External provider review not requested.
- Rollback: scoped revert of the release commit. No migrations or shared state changes.

## Current limitations
The provided HTML is being integrated as the owner-approved additional lesson. Earlier class photographs cover prism/cylinder volumes, not the sphere topic. Local Chromium navigation in the current chat environment was blocked by administrator policy; repeat the exact candidate browser tests in the normal CI/work environment before release. No current live publication is asserted.

## 2026-12-11 — home navigation and concurrent vector practicum
Exact prior CI 12/13; public-home browser rejected the sphere link at 320 and 1280 px (minimum target height 44 px). Give the existing same-tab home link an inline-flex target of at least 44 × 44 CSS pixels. Preserve all lesson JS and math byte-for-byte. Compose the ninth card into current main without removing the separate vector practicum from #1015. Rebind only the two source pages; preserve unrelated provenance and sitemap entries. Rerun exact-head CI, including public-home browser, and the 24-question browser acceptance before release.

## 2026-12-12 — exact release gate, vector practice and geometry
The old head `982d97794d1a28c49897da22b3ef2eee086ac331` passed 13/13 reported check runs on its old base. Main `3d9c4724a6878467b9e5dba10ecdfa72ded25255` expanded vectors. Compose the ninth sphere card while preserving the direct vector link, 54 practice tasks, 9 assessment and 18 notebook tasks. Add the established tangent-radius right-angle mark in research only, leaving the practice question unspoiled. The answer bank, checking logic and progress key are unchanged. Add `lesson9-sphere` to existing college CI without removing any old gate: 24 wrong/hint/correct attempts at 360/768/1280 px, tangent and central section, keyboard Enter, persistence, reset cancellation, real catalog round trip and layout. Syntax and source checks are not browser acceptance. Release still requires exact candidate CI and browser results. Board holds unchanged.

## 2026-12-14 — current catalog and error feedback
Compose with current main `8befa304635cfff36c15cf0ca34cb3d891fb8182`: retain the expansion to 90 vector practice tasks (18 on area, height and volume), 9 assessment and 18 notebook tasks. Update the existing strict browser assertion to the current exact counts, not a weaker presence check. Under the new AGENTS hint rule, keep the 24 answers and existing staged hints unchanged, but give each wrong answer a concrete current mathematical next action; for choice questions distinguish the selected misconception. Extend browser checks for all 24 wrong-action cues at all three widths and common diameter/area errors. Do not infer unknown reasoning from a numerical answer. Existing progress key, geometry, navigation and correct answer logic unchanged. Rebind only the catalog and sphere with exact source receipts. No release before exact candidate CI and browser acceptance.

## 2026-12-17 — diagram and hint acceptance
The integration on e99ac001 retains the new Peterson binding and all current routes. In research, distinguish an external plane from a secant or tangent and mark the perpendicular to the external plane. Keep rounded radii in the calculation with an approximation sign. Separate point and length labels at narrow widths. In exercise 3.3 the hint now asks the learner to locate the foot of the perpendicular before choosing the answer. Preserve all 24 keys, progress, help stages and the unmarked initial tangent diagram. Test diagram labels, the near-tangent and near-central sections, and the external plane in addition to the existing browser checks. Rebind the lesson only to its reviewed source.
