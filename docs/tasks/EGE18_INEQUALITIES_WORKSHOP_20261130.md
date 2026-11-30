# ЕГЭ база № 18 — публикация мастерской неравенств

- Task: publish the owner-requested standalone inequalities workshop.
- Date: 2026-11-30
- Base branch: main
- Base SHA: a7a307f3a83b8547b0f7654740a5dba53910e3c2
- Branch: publish/ege18-inequalities-workshop-20261130
- Review level: MEDIUM (isolated new trainer using existing static HTML pattern).

## Goal and scope
Publish the supplied autonomous HTML at `trainers/inequalities-workshop-ege18.html` for a direct student link. Preserve its 15 guided tasks and 4 matching exercises. Add only a return link to MathExam home. No student identifiers, lesson scan, account, API, board integration, catalogue or homepage changes. Public SEO gate requires a sitemap entry: add the self-canonical and description, one reviewed seed, and its sorted generated sitemap URL.

## Acceptance criteria and checks
- HTML and inline JavaScript load; 15 guided and 4 matching tasks present.
- Node syntax check passed. Local Chromium (390px viewport): no horizontal overflow or runtime errors; automated traversal of all 82 steps and 4 matching groups completed, 19/19 credited; home link points to /.
- External review not performed under standing owner authorization. Real student pilot and browser persistence across reloads not verified in this run.
- Initial CI exposed the missing sitemap URL. Corrected using the existing seed and sitemap generation format; rerun required CI and live URL verification before reporting publication.

## Risk and rollback
Independent static page; no existing routes or shared runtime modified. If necessary revert the isolated release. Progress is browser-local; no identifying data or server writes.

## Permissions
Owner explicitly requested publication in this conversation. Branch, commits, PR and release authorized under [standing owner policy](../OWNER_RELEASE_AUTHORIZATION.md) after applicable checks. No external audit required. No unrelated changes.

## Public home-return compatibility
The navigator gate identified two new workshops without its standard home-return marker, including an independent page already merged into main. Both existing home anchors are normalized to href="/", target="_self", data-mathexam-home-link. The other workshop's learning content is unchanged. Preserve main's independent OGE release and rerun all checks on the composed candidate.

The sitemap-wide navigator preservation gate also requires the exact standard deferred navigator pair on each public sitemap page. Added the pair to the new EGE workshop only. Its original inline trainer remains unchanged and independent of those optional website scripts.

## Accessible return target
The full browser gate reported the two direct home links were reachable but did not meet the 44px minimum target. Both now have a 48px minimum height and inline-flex layout; no teaching content changed. Local Chromium on the EGE workshop at 320px and 1280px measured 50px and 48px respectively and passed the trial click. Repeat the mandatory CI on the final head.
