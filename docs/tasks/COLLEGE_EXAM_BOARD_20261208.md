# College exam — shared board and publication (2026-12-08)

- Review: MEDIUM (existing board protocol; no changes to server, SDK, room permissions or educational content).
- Base: main at 94f65b507d1267e45b08aee5af00e584ffce7b18.
- Branch: feat/college-exam-board-20261208.
- Owner requests the existing version 3 HTML (72 problems, 456 verified steps) on MathExam and synchronized with the interactive board. Publication is explicitly authorized after applicable gates.
- Direct course entry: /trainers/college-exam/index.html; no learner names or private photos. This ticket-specific practice page is noindex, available by link and in board picker.
- Preserve all three variants, exact authored step data, fraction editors, hints, direct check button, two mock exams and independent storage. Board mode starts with isolated state, transports semantic values only, uses the existing bridge, and never reads/writes personal storage.
- Scope: one trainer, one manifest entry and one picker entry; dedicated browser acceptance workflow. No modification of unrelated learner cabinets or the board server/SDK/permissions.
- Gate: COLLEGE_EXAM_BOARD_OK after genuine synthetic two-client test and all relevant registry/CI checks. Validate teacher→student, wrong/correct responses, hint, fraction draft, task/variant change, control handoff, reload/late join, malformed state, personal isolation and standalone regression. Before merge compare the validated base with authoritative current main; revalidate if drifted. Verify Pages + Amvera registry and actual two-client public room after deploy.
- Risks: oversized/invalid semantic state, lost partial numerator, false personal completion, divergent state after reconnect. Existing bridge validation and authorization, exact bounded restoration, explicit status, dedicated test. Rollback: scoped revert of this PR, preserve all other room data and personal storage.
- Checks performed during preparation: exact data equality against owner-supplied v3 and syntax parse of trainer JS and browser script. No external reviewer; no successful production sync claimed before deployment verification.
