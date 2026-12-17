# MathExam · Same-tab January links

## Identity

- Task: Keep the January family contact draft aligned with the selected track in the same tab
- Owner: MathExam
- Date: 2026-12-17
- Base branch: main
- Base SHA: 9c1b5170ed4c6ac93dd3787e81de59e5d037f5d5
- Planned branch: fix/january-intake-same-tab
- Review level: SMALL
- Related: #1145 and #1147. No related ADR.

## Goal and evidence

Release QA on the public site found that following #a and then #b without reloading moved the viewport to the second group but retained the first group in the contact draft. Fresh loads worked. A regression test reproduces the stale selection on the published baseline. This follow-up resolves that specific defect.

## Approved scope and acceptance

- Update only the existing January direction handler and its focused tests. Reapply the same topic and draft logic when the URL fragment changes to a group. A bare URL offers help choosing a group. Ignore the contact anchor.
- Keep the selected grade, availability and optional code. Preserve removal of the code. No new routes, contact channels, commercial terms, storage or changes to trainer content, privacy, CI or global navigation.
- Verify both directions, the reply link, clearing the fragment and untagged traffic via node tools/partners-january.test.cjs. Run git diff --check and applicable CI. Final marker PARTNERS_JANUARY_OK. Verify on Pages without sending a message.

## Review and rollback

Small isolated navigation correction in the owner-requested partner enrollment flow. No teaching consultation or external review required. [Standing owner policy](../OWNER_RELEASE_AUTHORIZATION.md) applies after green gates. No private data involved. Risk is changing a selection while following an unrelated anchor. The test verifies #reply is ignored. Revert this fix separately through the normal workflow if needed.
