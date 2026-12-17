# Геометрия по памяти для 7–11 классов

## Identity and permissions

Owner requested integration into the main site, comparison against school geometry textbooks, filling gaps and mobile verification. START is granted for this work. This is one HIGH task on `codex/geometry-recall-20261217` against `main`. The catalog snapshot was `b041ad9108dae15328abd7c91bc2f1a898ae27ca`. The branch fast-forwarded to `ef2d2430d04e9c8756044c2dac85aaeb83ed265e` including #805 before the first commit. Its Vilenkin catalog edits are preserved. No ADR change.

[Standing owner authorization](../OWNER_RELEASE_AUTHORIZATION.md) covers this branch, local commits, push, Draft PR, ordinary synchronization, readiness, squash merge on passing gates and production verification. Record the exact validated pair, execution results and release hashes on the PR.

## Scope and acceptance

- Integrate the existing recall sequence on the public MathExam site with entry points from home, the course directory, geometry courses and textbook navigation. Retain reviewed source pages and offline book payloads. Apply the site navigator only to the public web copy.
- Add school theory, original spoken drawing steps and application pairs. Expose short first-step hints, delayed retries, method selection, mixed checks, progress transfer and an offline download. Do not upload student work.
- Deliver a [reproducible coverage map](../reports/GEOMETRY_MEMORY_COVERAGE_20261217.md) and a lookup in the course. Comparisons use MathExam contents inventories. They cannot establish coverage of every proof or problem.
- Test short, narrow and landscape layouts, both subjects, media playback and failure, mistakes and return visits. No promises of effectiveness, full-text textbook replication, real-pupil evaluation, billing, server or account changes.

## Review, checks and rollback

HIGH because the scope combines a substantial expansion of existing learning interactions, formula content, navigation and media. No new shared trainer engine. The learning question is whether recalling a theorem without seeing the result transfers to choosing a method and solving with new data. External advice and independent provider audit were not requested and were not run under standing policy. Content authors checked original diagrams and paired solutions. Separate agent reviews covered wording, answer keys, mobile behavior, repeated hints, cross-tab state and the distinction between a theory illustration and exercise givens. No remote learner data was supplied.

Run the [course checks](../../tools/geometry-memory/README.md), site home and navigator checks, sitemap, SEO, diff hygiene and applicable GitHub checks. Final gate is GEOMETRY_MEMORY_PASS with the validated commit pair in the PR. Physical devices and real learners remain untested.

Sample review at `?topic=core-18` uses height 7, slope length 14. The hint asks for opposite and adjacent sides of the triangle. Entering 60° instead of 30° leads to the sine ratio and a fresh projection task with length 20 and angle 60°. The result 10 can be entered with a decimal comma. An assisted attempt cannot promote the level. At `?topic=ninth-03` the potentially misleading acute theory sketch is no longer shown beside the independent obtuse-angle exercise.

Risks include handset media support, mobile obstruction and overstating coverage. Step captions, fallback drawings and the coverage report address these. Rollback is a revert of this one PR through the established release path. No schema migration on the server. Keep the `geo-recall-v2` key and existing IDs so a locally exported backup remains recoverable.

## Integration review

The first draft displaced a numbered home exercise by inserting another entry inside the numbered collection. The final course uses the full-page card pattern. All 34 existing indexed destinations and labels match the baseline in sequence, including the fractions route at `#otkryt-21`.

The school journey browser check also failed on unmodified `2889cc0fd9497babd69cfc493ff24052972b1112`. The first equations link belongs to a closed topic and four mobile links belong to a collapsed menu. The browser test opens these controls before checking the exact first links. It still checks the initially visible shortcuts, the primary trainer link and the no-JavaScript fallback. It additionally verifies the geometry entrance, answer reveal, browser return and visible original shortcuts after return. Independent browser review reproduced the baseline failure and checked the changed sequence. The branch includes the unrelated Peterson 5 update from #1127 through an ordinary merge.
