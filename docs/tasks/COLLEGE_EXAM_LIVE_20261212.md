# College exam practice on the individual shared board

Requested by the MathExam owner on 2026-12-12. Audit college-exam with Fable and make the changes needed for teaching on the interactive board. Branch `fix/college-exam-live-board-20261212` from main `47f6be690451e7fdbc873619a776afc2286c09de`. Review level MEDIUM. This adds an existing course to the existing guarded handoff and room preparation paths. The working SDK, registry and room authority remain unchanged. ADR 0001 is proposed.

## Reproduction and scope

With two Chromium contexts and the actual local Socket.IO server, the original lost a prepared value on “с текущими записями” and lost a final edit on immediate give/return of control. A passive viewer with a 751px pane had the hint at y=1118 and could not scroll. An empty check and edits after an error displayed differently. A displayed value could disagree with the checked answer.

- Share the current public exercise and variant from the course, never local progress or drafts in a URL. Keep the explicit empty-room and carry-work choices distinct. Recognize the literal same-origin directory link.
- Verify current turn, frame and room as for the vectors course before voluntary handoff. Keep the host, picker and browser tests scoped to this trainer. No changes to server, group lessons, protocol, permissions or saved-work keys.
- Show a compact task and keep the observer on the current action. Preserve drafts and reject inconsistent displays. Provide specific help for invalid fractions, roots and interval brackets. Keep practice notes out of the mock exam.
- Preserve the 24 topics, 72 tasks and all 456 steps. Correct the missing i in complex subtraction, qualify exponent/logarithm rules and clarify intermediate instructions. Treat explicitly uncertain photo readings as training examples.

## Review and acceptance

An independent calculation checked 513 expected field values against the exercise data. Original ticket photographs and a real learner pilot are outside this check. Independent technical review covered draft transfer, the observer viewport, notes, malformed interval text and examination round trips.

The requested Fable 5.2 consultation on selected public source excerpts returned substantive advice at 2026-12-12 16:32:34 UTC. A prior length-limited response had no text. Addressed the transfer race, narrow display, numeric feedback and endpoint coaching. Existing decimal normalization, status announcements and local draft saving were retained and checked. No credentials or pupil data supplied. This is design advice. Record any exact candidate review separately in the PR.

Acceptance requires syntax and diff checks, registry and integration suites, adjacent host selection and transfer tests, COLLEGE_MATH_LAYOUT_OK, COLLEGE_EXAM_BOARD_OK and COLLEGE_EXAM_COMPACT_OK. Exercise the real teacher and viewer on a local server, immediate bidirectional handoff, empty and prepared rooms, hints, wrong and corrected work, fractions, interval union, examination, reload, late join and isolation. Check the deployed exercise and board separately.

Release under [standing authorization](../OWNER_RELEASE_AUTHORIZATION.md) after applicable gates, with fresh main and head verification. Record the PR, commits, checks, base movement and release evidence in the PR. Roll back by reverting only this change and repeating the checks. No storage migration or data reset.
