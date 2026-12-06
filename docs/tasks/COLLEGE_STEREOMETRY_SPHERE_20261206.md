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
