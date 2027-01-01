# MathExam CI — shared public dependency coverage

- Owner: Наталья Михайловна Алябьева.
- Base: `main` at `64aba4278975ab62d16ae4f4b81464c538f4e893` (verified merge of #1441).
- Task branch: `ci/shared-dependencies-20270101`.
- Review level: MEDIUM; CI event-filter configuration only; no runtime changes.
- Scope: continuation of the owner's January 1 CI stabilization task. Preserve every existing job, event, path, permission, timing, assertion and protected book edition; add only confirmed shared runtime dependencies to applicable path filters.

## Why

Shared assets affected separate browser gates on the January 1 failure wave without always triggering them when edited in isolation. #1441 fixed four observed gaps and a Vilenkin state synchronization race. A read-only review of all 134 workflow definitions and exact current test entry pages found additional omissions. The School journey exact-composition workflow is intentionally left unchanged: its gate is pinned to historical PR #749 and a staging branch, not a general current-main gate. The point is to run existing relevant gates before release, not increase CI indiscriminately or make red tests green by weakening them.

Evidence at the base:

- `learning/index.html` loads `/learning/site-return.js`; `tools/learning-public-return.browser.cjs` opens the actual cabinet and embeds `trainers/task19-trainer.html`, which loads navigator-data and navigator-widget.
- `index.html` loads navigator-data, navigator-widget and atlas; both `tools/school-journey.browser.cjs` and `tools/school-journey-composition.browser.cjs` open the live home route. `tools/school-percent-returns.browser.cjs` opens `learning/grade6-ratios-proportions.html`, which loads site-return.
- `tools/oge-learner-entry.browser.cjs` visits OGE trainers, including task19 and task6, and foundations/OGE course entrance. The exact route fixture includes OGE tasks 20–25. These pages load navigator-data and navigator-widget.
- `tools/seo-entrypoints.browser.cjs` opens the home page and geometry-course/grade7 catalogs, checks visible first-steps links at 320/390/1280 widths, and asserts no JavaScript errors. It also visits public trainer routes and the profile second-part route. The geometry catalog and atlas pages load navigator-data and navigator-widget.
- OGE reader checks include the book links page (`books/oge-links.html`, loads site-return) and geometry atlas pages (navigator-data/widget). Public navigator browser shards use the full `assets/assistant/pages.json` set.
- `assets/assistant/navigator-widget.js` dynamically loads `learning/site-return.js`, `assets/atlas.js`, and on eligible trainer/part-two pages `assets/atlas-keys.js` or `assets/atlas-family.js`; it loads `assets/assistant/widget.css` for its visual controls. CSS can change viewport and navigation visibility. Preserve every existing condition and add only demonstrated dependencies of the tested routes.

## Acceptance

1. Exactly 10 existing workflow YAML files and this task specification change; only previously absent positive path entries inside existing path filters are added. No workflow/job/step/permission/concurrency/timeouts or runtime content changes.
2. Parse before and after YAML, verify all non-trigger configuration and event sets exactly identical, every original path retained in order, no duplicates, and added paths match the actual assets.
3. All original applicable GitHub Actions workflows on exact candidate must complete successfully. No forced merge, skipped required check, disabled TLS or test weakening. Record conditional skips honestly.
4. Confirm exact current main/head and the base-to-merge file set, blobs and tree, then confirm deployment and post-release checks.
5. Rollback if needed by reverting only this config patch. No learner data changes, no published book editions changed. Historical product integration PR #1435 and other obsolete branches are outside this narrow release and are not automatically merged.

External consultation not requested; focused technical review under standing release authorization.
