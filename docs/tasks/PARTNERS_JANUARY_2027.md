# MathExam · Партнёрам

## Identity

- Task: referrals to the January 2027 profile mathematics groups
- Owner: MathExam
- Date: 2026-12-17
- Base branch: main
- Base SHA: 016fe719c7ad552fc42af0858a2255844704ba9e
- Planned branch: feat/partners-january-2027
- Review level: MEDIUM
- Related issue or ADR: none

## Goal

Give independent tutors a clear way to ask about cooperation, then share an invitation with a family that asked about lessons. Keep the decision to send or omit the code with the family.

## Context and evidence

The owner requested a partners section and January recruitment. Payment terms, including the amount, must be agreed privately before any referral. Reconciled the project status against the public home and teacher pages and the January enrollment work in #1145. The existing January page defines tracks, class times, price, contact routes and expiry. It builds drafts and has no automatic booking service. The new page uses the existing author photo, navigation and contact channels. No trainer or platform ADR changes.

## Approved scope

- Publish /partners/ with a contact draft, two groups, links and transparent reward disclosure. Add links from home, /pedagogam/ and /kollegam/, a public SEO entry and sitemap location.
- Add an optional referral code to the January page. Reject malformed or repeated parameters. A checksum only catches mistakes. The owner checks issuance and attribution separately.
- Exclude paid referrals to a teacher's own school pupils. Do not collect child contacts. No storage, analytics, new service, direct outreach, payment processing, published reward amount or account data in this change.
- Preserve all training routes, existing contact destinations, redirects, lesson terms, release checks and site-wide assets.

## Acceptance criteria

- [x] Partner can request terms or enter a code, pick a track and copy a draft.
- [x] The same optional code appears in the visible family draft and its contact links. Removing it also clears the query. Existing untagged traffic works.
- [x] January prompts close on 4 January 2027 at 15:00 Novosibirsk time. General cooperation remains available.
- [x] No individual information in public links beyond a pseudonymous referral code.

## Checks and gates

- Run node tools/partners-january.test.cjs, node --check partners/partners.js and git diff --check. Validate the public path and sitemap. Inspect mobile and desktop, both tracks and opt-out without sending messages.
- Final gate marker: PARTNERS_JANUARY_OK and applicable repository checks on the reviewed head. Full site gates run on GitHub because local review uses a focused snapshot.
- After merge verify Pages delivery, partner entry and the live family draft.

## Review and release

- MEDIUM for bounded public navigation and static client-side form integration. No learning sequence changes. Trainer consultation is not applicable.
- No external audit requested. [Standing owner policy](../OWNER_RELEASE_AUTHORIZATION.md) of 2026-11-02 covers this requested release after checks. No handoff of personal or private data.
- Main risk is stale or misattributed recommendations. Confirm terms personally, check codes manually, expose opt-out and hide expired offers. If the release needs rollback, revert just this squash commit using the standard reviewed flow. Keep the independent January page.
