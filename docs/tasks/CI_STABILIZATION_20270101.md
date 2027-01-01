# MathExam CI stabilization — 1 January 2027

## Identity and approved scope

- Owner: Наталья Михайловна Алябьева.
- Base: `main` at `93d4f0ebc55515a4c42c34c6c5056d0238f96d57`.
- Task branch: `ci/stabilization-20270101`.
- Review level: MEDIUM (test infrastructure and trigger coverage; no product, deployment, or protected content changes).
- Owner requested stabilization of all failing CI on 1 January, with checks retained. Release under [standing owner policy](../OWNER_RELEASE_AUTHORIZATION.md), only after exact candidate checks.

## Evidence and scope

The 1 January notification wave mixed stale runs, test fixture drift, browser synchronization races, and release-version mismatches. On the pinned base, the independent collection-context self-test passed using exact repository blobs. Current main's 11 returned push runs pass, but dependency path filters do not exercise all affected gates. This task brings narrowly reviewed CI-only fixes from the current candidates to a common base so future shared navigation changes run the affected workflows.

- OGE minimal: retain the exact ordered resource allowlist; add the existing masthead loaded from `learning/site-return.js` (see run 53116248815 and successful 53120036162).
- Self-study video: serve only the additional reviewed local classroom, masthead and geometry session resources; retain loopback-only requests, method/type/path checks and resource-error assertions (53115471039; successful 53120035903).
- Vilenkin 5: wait for the intended circle SVG on both boards, not any SVG from the preceding lesson; retain the complete state comparison (53115471635; successful 53120036190).
- Profile practice: wait for the practice host to detach, not only the disappearance of `dialog[open]`, so the close handler and focus restoration complete (53116248837).
- Add precise shared-resource path filters to existing OGE minimal, self-study video, profile start and Vilenkin gates, without narrowing any trigger or changing permissions, jobs, tests, timeouts, or concurrency.
- Do not change frozen book files, student application code, existing PRs, branch protection or deployment settings. Closed branches are historical records; unresolved large conflicting integration PR #1435 is reviewed separately and not merged automatically.

## Acceptance criteria

1. Only the four test fixtures, four trigger lists and this task specification change. No skip, ignore, lowered assertion or broad network permission.
2. Every original workflow trigger and job is preserved. Each new public dependency path triggers its affected workflow.
3. Run the original OGE minimal, video, profile and Vilenkin gates on the exact new PR candidate. Record failures and pending jobs honestly; do not release until applicable gates pass.
4. Retain independent mathematics, resource identity, user state, and all protected edition bytes.
5. Confirm exact main/head before any release and check diff and deployed state under AGENTS.md.

## Risk and rollback

CI trigger expansion increases runs only when selected shared assets change. This is intentional to catch cross-course regressions before release. No learner data or production assets are edited. A scoped revert of this test-only commit is possible; do not revert by disabling the checks.

External provider review: not requested or performed. Full CI for the exact candidate is required.

## Base movement and revalidation

While the draft was opened, main advanced to `eca92490e4eaa1949a50b33d5c05b0aeb837eeec` via the approved SEO PR #1440. That release already contains the OGE runtime allowlist, local video resource allowlist (exact request-URL variant) and profile host-detachment fixes. Preserve those new main versions unchanged, including the stricter request URL predicate, and do not copy earlier equivalents over them. The new delta relative to main is exactly four trigger-list expansions, the Vilenkin browser synchronization test, and this task document. Original repair commit `f39073fd2a65691c4fa2f587736ca6be2dee14a3` is retained in history. Re-run the original gates on the composed candidate; no stale approval or completed check is carried to the new head.
