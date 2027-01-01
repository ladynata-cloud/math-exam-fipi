# CheapDev audit connection preflight

Review level: HIGH (credential boundary). Owner request 2026-12-02: resolve cloud access to the existing prepaid CheapDev key for external MathExam reviews.

## Scope
- Establish an authenticated model-catalog request and, only on explicitly selected manual probe, one generation request of at most 32 output tokens.
- Separate environment `cheapdev-audit`, environment secret `FABLE_API_KEY`. Owner configures the environment restricted to the protected default branch, after security review; do not create or transfer credentials in this PR.
- Fixed HTTPS origin `https://cheapdev.store/v1`. No redirects, no PR checkout, no repository or artifact writes, no secret/body logging, no third-party action, no untrusted input prompt. Empty GitHub token permissions. Default mode makes no generation request. No scheduled or comment-based trigger.
- Choose the first model actually present in the authenticated catalog from the explicit owner-authorized Claude list. A catalog response does not establish generation availability, model provenance, or balance.
- Paid probe uses one idempotency key per run, rejects reruns, no automatic retry/fallback after POST. Check the provider's history and remaining balance if the result is uncertain. Do not add funds.
- This is connectivity infrastructure only; it does not submit the four full course reviews, publish courses, change their branches, or establish unattended dispatch. A separate scoped queue/dispatcher is required after a verified probe, with exact head/base receipts, sanitized reviewed content, per-task deduplication and bounded charges.

## Acceptance and release
1. Review the workflow and the environment restrictions independently; do not add the secret before this.
2. Validate YAML/Python and test absent key, missing model, catalog-only, successful probe, invalid response, HTTP errors, redirects and no retries with mocked network.
3. Verify current base/head and applicable CI. Only after passing the security gate, merge under the standing approved scope.
4. Owner explicitly configures a GitHub Actions environment secret (not a Codespaces secret); restrict deployment branches to main. GitHub CLI can accept the existing secret via stdin from the authorized Codespace, subject to permission.
5. Run catalog mode on main, then probe mode only once after checking prepaid balance. Record actual run URL, selected/reported model and usage. Stop on uncertain results.
6. Rollback: disable workflow, remove environment secret and revoke/rotate key if exposure is suspected. No automatic review trigger or spending has been configured by this PR.

Provider docs: https://cheapdev.store/docs and https://cheapdev.store/models
GitHub secret scope: https://docs.github.com/en/code-security/reference/secret-security/secret-types

Status at preparation: no key read or copied, no network request to CheapDev, no paid calls, no changes to main.