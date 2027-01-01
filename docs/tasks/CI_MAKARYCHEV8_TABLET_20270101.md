# MathExam CI — Makarychev 8 tablet first screen

- Owner: Наталья Михайловна Алябьева.
- Base: `main` at `ed3554016da69c3ad788622b446dc80db3559374`.
- Branch: `fix/makarychev8-tablet-ci-20270101`.
- Review level: MEDIUM; local CSS, stylesheet cache key, and exact shared path dependencies; no mathematical/content, state, or test changes.
- Scope: continuation of the owner's January 1 CI stabilization instruction. Do not weaken tests or existing workflow behavior.

## Reproduction

Current-gate audit PR #1443 run 53133808143 job 164536049953, exact product tree at `ed3554016da69c3ad788622b446dc80db3559374`, passed independent mathematics, six worked-solution shards, import, learning/state, 887 root engine checks, shared board, fraction browser suite and roots format/legacy reload. The original first-screen contract failed for roots-314-build and roots-353-a on 768×900: #task-graph bottom 910.734375px (420×309.97px, y=600.765625). Keep the complete diagrams, text, tap targets, and original layout assertion.

## Changes

Reclaim 26px of stacked tablet vertical whitespace in the 601–900px lesson layout (header 16→10px per side, main top padding 18→12px, problem vertical padding 24→16px); do not shrink mathematics or controls. Update only stylesheet cache key in the HTML. The exact workflow also uses the shared navigator (including its CSS), course examples and download assets referenced on the course entry; extend both existing path filters for direct dependencies, retaining every previous path, event, job, timeout and assertion.

## Acceptance

- Exact base source blobs, narrow diff, no math/learner data/book edition changes.
- Original Makarychev 8 course quality gate on exact PR head passes every original job (including the 1127 cards × four viewport layout checks and all original guided journeys). No test or gate bypass.
- Verify current main, CI, exact released merge tree and GitHub Pages deployment.
- Revert only this narrow patch if release checks fail; preserve learner work and all prior release changes.

## Follow-up verification on the same branch

A CSS-only version change failed both test-course.cjs and test-release-boundary.cjs on f3327a9.
Use one cache key for all coupled runtime files on both entries. Keep the original checks.
At 640 and 901 px wide the initial spacing change still left 9 and 4 of the 66 chapter diagrams below 900 px respectively (headless Chromium 152).
For graph tasks reserve additional space at 601–1100 px by tightening margins and line spacing without changing font size, axes or controls.
Also track learning/site-return.js, dynamically loaded by the navigator, in both existing event lists.
No change to instructional content, grading, records, canonical URLs or indexability.
