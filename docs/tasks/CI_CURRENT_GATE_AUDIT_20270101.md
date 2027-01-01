# MathExam CI — current-tree verification of legacy failed gates, 1 January 2027

- Base: published main `64aba4278975ab62d16ae4f4b81464c538f4e893` (verified merge #1441).
- Branch: `ci/current-gate-audit-20270101`.
- Review level: MEDIUM. Verification-only draft PR, **not a release candidate**.
- Objective: determine whether historical red checks in outdated open PRs are still reproducible on the currently published product tree. This is not a request to merge, close or rewrite those historical PRs.

The repository has 2,011 inventoried branches and 193 initially open PRs. 104 branches have historical failure/cancellation on their exact recorded tips. Thirty open legacy PRs with their own changes and no current integration include 79 failed workflows and 110 failed jobs; all 110 logs were read. Previous current-tree evidence covered 23 of 45 distinct historical red workflow labels. Twenty other workflows still exist on main and have their own workflow path in a pull-request trigger. Two workflows (trainer-answer-integrity and learner-robots-audit) had no commit on main and are not restored from old branches; the existing current numeric-answer-regression gate is run instead as related coverage, not claimed to be identical.

To trigger only the relevant original gates without a new dispatch capability or artificial product changes, append the same no-op YAML comment to 21 workflow files. No runtime content, book bytes, job, event, path filter, permissions, timeout or assertions change. Use YAML before/after equality, exact base blobs and exact candidate diff to certify this. Separately recorded #1442 may change shared workflow filters only, but this verification snapshot remains pinned to its base.

Acceptance: record exact SHA and original workflow results, investigate any actual fails and distinguish infrastructure from product. Do not merge the verification comments; after reporting, the draft can be closed as an audit with history kept. No deployment or learner data changes.
