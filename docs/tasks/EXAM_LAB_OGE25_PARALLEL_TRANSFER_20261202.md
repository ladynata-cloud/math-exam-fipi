# EXAM-LAB-852-A01 — поиск вспомогательной параллели

- Owner: MathExam; date: 2026-12-02.
- Base: main @ 13db67037455e3ac5f87e6d0fb9e3f66e8ff83d8.
- Branch: lab/oge25-parallel-transfer-20261202.
- Review level: NEW_ARCHETYPE (experimental standalone interaction).
- Scope: #852 line A, linked #850, #807, #818; existing OGE #557/#636/#644 preserved.
- Release authorization: [standing owner policy](../OWNER_RELEASE_AUTHORIZATION.md). This request authorizes the bounded pilot and draft PR; release only after applicable gates, not in this iteration.

## Goal and context
Teach discovery of an auxiliary parallel in a trapezoid rather than recognition of a pre-drawn line. The known sum of base angles gives a right triangle after moving a lateral side parallel to itself. Existing course already contains trapezoids; this is an isolated methodological prototype, not another course, not an official FIPI item or a claim of full coverage.

## Scope and files
Only docs/exam-lab/oge25-parallel.html, docs/exam-lab/test_oge25.py and this specification. No main, live course, bank, board, assistant, navigation, shared state or release files changed. No data sent outside the browser. Revert the pilot by closing its draft; no migration.

## Teacher protocol (15–20 min)
1. Ask for an idea before the calculation. Do not mention the parallel or right triangle yet. If no idea: offer the hint button only as needed; levels target height, difference of bases, then the exact auxiliary construction.
2. Ask why AE = AD − BC and why the angle at B is 90°, then find the unknown leg and height. Compare the written reasoning with the worked solution.
3. Two near-transfer tasks: the known leg changes, then the base difference and leg ratio change. Keep the auxiliary line hidden until explicitly requested. No prompt from teacher during first attempt.
4. Record correct first numerical attempt and hint use separately from proof. Numeric success is not proof mastery. On paper mark three independent reasoning elements (parallel/parallelogram, angle, area/height) as present or absent; do not call this an official exam rubric.
5. Delayed probe (teacher only, 1–3 days): bases 30 and 13, AB=8, sum of base angles 90°. Derive the auxiliary line independently, without the old drawing. Answer 2580/17: missing leg 15, height 120/17, area 43/2 × 120/17. Do not show the answer beforehand. The two digital transfer tasks are near transfer; delayed probe still same family, not evidence of broad far transfer.

## Math and technical evidence
Exact reference: d = AD−BC, right triangle legs AB and CD, h = AB×CD/d, S = (AD+BC)×h/2. Three fixtures: 48, 312/5, 594/5. Coordinates verify the parallelogram translation, both leg lengths, perpendicular vectors and polygon shoelace area independently. Local command: python docs/exam-lab/test_oge25.py (Python Playwright and /usr/bin/chromium required). 21/21 exact mathematics checks; 72/72 Chromium assertions at 320/390/768/1280 px using page.set_content of the HTML. Browser navigation via file:// blocked in execution environment; in-memory HTML was tested, not public URL. Checks cover malformed denominator, no construction initially, three hints, right-angle mark, no premature reveal without an idea or correct number, resetting state, accepted exact fraction and comma decimal, wrong answer guidance and separate independent transfer count. HTML blob bcac671104c824fee8effa69eff85ef3142fcf45 verified identical to local tested file. Full repo CI and live integration not yet checked; actual pupil proof and retention not measured. No claim of ready release.
 
## External review
Fable consultation requested: not run; FABLE_API_KEY absent in current execution environment, no authorized terminal in fuzzy space yodel. 0 calls, 0 attributable tokens and spending. No substitute API, no private data. When available: sanitized problem/solution/hint sequence, critique disclosure timing, alternate geometric strategies, check mathematical edge cases and compare prototype with contrasting method. Record actual provider/model/request/usage and review exact candidate; do not call this current pilot externally reviewed.

## Next
Run applicable CI, inspect visual rendering and compare with current #636/#644 route before integration; test actual pupils with teacher and delayed task. Next laboratory topic B (profile second part) unless a release blocker has priority. No new competing course or branch for the same pilot.
