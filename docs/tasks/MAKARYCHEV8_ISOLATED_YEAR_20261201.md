# Макарычев 8: изолированный выпуск годового маршрута (2026-12-01)

- Owner: поручение владельца MathExam от 01.12.2026; START granted.
- Base: `main` at `00d4181548a8e60d24bcf26660fac2582dc5dda8`.
- Branch: `course/makarychev8-year-20261201`.
- Source candidate: [#736](https://github.com/ladynata-cloud/math-exam-fipi/pull/736), exact head `1bb818cc5c415265d8d3695624fe882563376e90`, shared ancestor `85f4aa28803bc0203cccf3a1b5ad5d64d6d05d14`.
- Review level: MEDIUM (large but course-local candidate; no new protocol, persistence or server contracts). Authorization: [owner policy](../OWNER_RELEASE_AUTHORIZATION.md).

## Goal and boundary
Restore the previously prepared continuation inside the existing 2024 course. No new course, no changes to other textbook courses or board registry. Keep the 51 existing topics and prior public URLs, task indexes, IDs, room schema and learner records. Existing board wrapper and offline downloads accompany the same source candidate. The shared #736 is not merged.

The source map is for the 17th stereotyped 2024 edition, ISBN 978-5-09-116445-9. Chapters I–IV cover №1–1062. The prepared numbered continuation ends at №1087, with two clearly authored alternatives at №1076. Chapter V (№1063–1171) and VI (№1172–1270) are not fully covered by individual worked exercises; the difficult bank is №1271–1340. The 51-topic course must not claim completion of every printed number. The source map and the existing selected examples remain. Full source completion through 1270 and the difficult bank are remaining work, not part of this isolated candidate.

## Evidence and acceptance
The prepared source reports 3936 cards, 9055 steps (3701 textbook cards, 235 authored). Scope comparison of course directory at common ancestor, source and current base found 184 candidate blobs, zero conflicts, zero deletions or main-only files. Course runtime assets, board wrapper, dedicated workflow and offline outputs are carried with their exact source versions except the added release-boundary gate. No shared registry edits; the existing board-mirror entry and board adapter are retained.

Required: all original workflow checks on actual head, independent mathematics and checker contracts, every worked solution, build reproducibility, syntax, mobile Chromium, paired board/course assets, old indexed URLs preserved, all new source ranges truthful. The added gate checks old task IDs/positions against the actual PR base and compares mirrored asset versions and unchanged registry entry. It is not a live two-client test.

Before release: review actual delta and current base/head, full applicable CI, test two genuine synthetic board clients (same task, answers/steps, transfer, reconnect, isolation), verify live pages and rollback readiness. Do not bypass or weaken a failure. No real-pupil or external provider review performed in this run. The prior source reports are historical evidence only. Direct local clone is unavailable in this environment; live room and browser gates are unverified until observed. If gates are not completed, retain draft.

Rollback: revert the isolated release commit after verifying current composition; do not delete any learner data. No separate user permission is needed under the standing policy once all gates pass.
