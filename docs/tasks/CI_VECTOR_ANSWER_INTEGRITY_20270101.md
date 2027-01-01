# CI: exact independent vector answer accounting, 2027-01-01

## Identity
- Owner: Natalya / MathExam
- Base: main `47973bbc6d71b86bcb4921c2b463154e1b0b6e27`
- Branch: fix/vector-answer-integrity-20270101
- Review level: HIGH (learner results and retained progress, not a new trainer)
- Related: historical PR #598; original test `d81b7137c4170f89011fd8401b85ab5d6b940305`, exact current live source `99ead47108e0de2fe118f3f45684a9cb1cd0381c`.

## Goal and evidence
After explicit owner request to restore MathExam CI without disabling checks, replay the historical missing vector-answer contract on current main. On original #598 the 10 vector tests passed, on current main 3 passed / 7 failed; manual and automatic hints increment independent right/streak, stale handlers repeat attempts, incomplete input feedback. Theatre tests use an old DOM mock and are not evidence of a theatre runtime failure. No blanket merging of #598.

## Scope
Restore only the verified vector step assistance, input form feedback and one-completion guards from owner repository #598, keeping current titles, description, canonical, MathExam layout, bank/generator, exact math and direct entry. Preserve existing learner stats data; do not retrospectively re-score historic records. Rebuild the vector HTML and ZIP with the established exporter. Bind precisely the changed public source with source commit identity. Add original vector test byte-for-byte, isolated browser test derived from the original vector scenario (320/390/1280, offline 390) and package parity. Add a dedicated focused PR/main push gate, preserve all existing 134 workflows. No changes to theatre, rounding, book editions, other course routes or shared services.

## Acceptance
- Original vector unit test fails on baseline and all 10 cases pass on candidate; visible hints are distinguished from independent correct answers, stale handler cannot finish twice, invalid numeric format does not consume attempts, explicit hint feedback and saved stats correct.
- First-screen design and mathematical exercise bank retained; only relevant format error and independent/assisted result wording changed. Learner understands a malformed answer without seeing a math hint. Translation: keep distinct reason and assistance labels, stable numeric evaluation; check long labels on narrow screens and same attempt state. New learner design sequence not introduced. Existing archive test has a Russian format/feedback contract.
- Real Chromium cases use visible coordinates, not internal answer key; manual hint then proper answer and reload, independent subsequent answer. Include real screenshots and evidence; test offline with no external network.
- HTML/ZIP exact inline engine parity and deterministic original build; no protected book change. Verify SEO title, h1, description, canonical and existing mobile style unchanged. Compare source/base/expected hashes and exact branch parent; no publication before applicable fresh gates.
- Review of learning quality limited to the stated independent metric and error feedback; no real-learner efficacy claim or external provider review.

## Risks and rollback
Old data stays as-is; previous partial attempt cannot be regraded reliably. Separate current strict input parsing from mathematical error. Roll back only scoped commits with normal revert if a verified regression appears; preserve all records. Standing owner authorization permits this scoped CI restoration after checks; no force, reset, rebase, admin override or test bypass. Draft PR and exact-current-main verification required before release. No new owner decision needed for scoped fix; broader #598 integration is separate.
