# Common denominator: guided LCM and fraction transformations (2026-11-30)

- Owner-approved task: revise the existing common-denominator trainer; find LCM before converting fractions; display ordinary fractions with horizontal bars.
- Base: main `a7a307f3a83b8547b0f7654740a5dba53910e3c2`; branch: `fix/fraction-common-guided-20261130`; review level MEDIUM.
- Scope: existing public URL `/trainers/oge-basics/fraction-common-denominator.html`; a scoped progressive enhancement and regression scenario. Preserve original HTML, standalone independent check, task IDs, bank, storage, managed/cabinet and iframe/board behavior. No new personal data, API calls, paid services, or separate public page.
- Learning sequence: factorization columns, choose prime divisor and quotient, pair repeated factors individually, choose unmatched factors, multiply to LCM, calculate both additional multipliers, convert both fractions with visible fraction bars, compare/add/subtract, reduce if needed. Twelve examples including denominators up to 750. Original condition remains visible.
- Legacy public text fractions rendered as vertical mathematical fractions, retaining text semantics; old text-input notation remains for optional independent practice. Guided practice counts only session completions and does not claim independent mastery.
- Local Chromium: all 12 exercises completed at 320/390/1280px on standalone component; wrong prime/quotient, incomplete pairing, hint, Enter, correct results, no horizontal overflow. Final exact module `b868dca438213020b4c12651d08d3c2bef792666` also tested for fraction display, original draft preservation and mode switch in a minimal host. Actual full repository browser scenario added to existing CI; not yet executed locally.
- External review not requested, not performed. No real learner, classroom, or production test yet.
- Rollback: revert these scoped changes; old page and data remain unchanged.
- Authorization: explicit current owner request and standing publication policy `docs/OWNER_RELEASE_AUTHORIZATION.md`. Merge only after applicable gates and current-main/head verification.
