# BOARD_FLEET_ACCEPTANCE_20261125

- Base: `main` / `f8468b19b8e1f84f5009d429001c4b295898c8b0`
- Branch: `work/board-fleet-acceptance-20261125`
- Review: MEDIUM (test and release infrastructure only; no runtime data/protocol changes).
- Scope: owner requested continuation and a substantial block of board reliability work.

## Goal

Establish an independently repeatable fleet-wide acceptance audit of every registered
mirror. A green manifest is necessary but not enough: the real teacher and pupil
must load the actual adapter, agree on state, exchange ownership and recover state
on reload. This adds an independent CI workflow rather than duplicating #752 or
#753. #754 remains the manifest-evolution guard.

## Coverage

For each selected mirror: boot the full static site and locked board server on
loopback; verify registry projection; open its exact registered route; create a
temporary teacher room and isolated pupil context; observe SDK state; verify the
pupil initially cannot write; hand over control, request the pupil's real SDK
snapshot and compare it with the accepted teacher state; reload the pupil and
compare the actual adapter state again; return ownership. Check SDK diagnostics
and uncaught page errors. No injected state, real pupils, production rooms,
persistent stores, external model calls or authentication credentials.

Six independent deterministic shards. A manual dispatch or shared board/registry
implementation change runs the entire current mirror manifest. Ordinary PRs
select added or changed mirror authorizations, existing trainer filename matches,
and local JavaScript modules loaded directly by a registered HTML page through
`script src`. A change to `trainers/oge-1-5-trainers/percent-board.js` selects
`percent-table-trainer`. A shared script selects every registered page that loads
it. An empty selection reports zero. Use trainer-specific CI or a full scan for
transitive imports and dynamically constructed URLs. This is a common transport
and state-retention test, not a proof of mathematical correctness or all
possible interactions. A historical adapter may legitimately expose a failing
case; preserve the evidence and repair that adapter or record a separately
reviewed contract, never silently skip failures to obtain green CI.

Reports: per-shard JSON and job summary contain trainer ID, path, PASS/FAIL,
phase, duration, state byte size and sanitized diagnostics. No snapshots,
tokens, invitation URLs or external request payloads are written to artifacts.
Browser HTTP and WebSocket traffic is restricted to temporary loopback hosts.
The final aggregator verifies the exact merge candidate identity and compares
planned versus observed trainer IDs across all six reports. Missing, stale,
duplicate, truncated or failed shards cannot produce a green aggregate. No new runtime
dependencies; Chromium is pinned in CI.

## Gate / rollback

Run `node --test tools/board-fleet-plan.test.cjs` then
`node tools/board-fleet-audit.cjs --all --index 0 --total 6` with Playwright
and the server dependencies installed. All six shards together cover the entire
manifest exactly once. CI failure is not converted to success. No claim of full
coverage until the actual artifact reports are inspected. No live deployment
or external model review in this task. Rollback is revert of this test-only PR.
Release follows the [standing owner policy](../OWNER_RELEASE_AUTHORIZATION.md)
and applicable CI. No branch protection changes.

## Execution

Initial pure planner probes checked independently in the available JS runtime.
Full Chromium/Node checkout execution is delegated to GitHub CI; its outcome
is pending at initial commit. The existing #752/#753 branches are not altered
by this independent PR.

## First full audit: 2026-11-25

Run 45477384515 covered all 74 mirrors; 10 harness unit tests passed, but the
browser aggregate was 0/74. This is not evidence that all 74 trainers are
broken: the test incorrectly expected the pupil to retain control after the
last pupil connection closes, contrary to the server's explicit disconnect
policy. Correct the test to wait for control return, reconnect as a read-only
pupil, then hand over control again and verify the actual adapter snapshot.
Also sample the initial SDK snapshot atomically with the host-accepted state
instead of demanding an unnecessary second message after hydration. These
changes preserve the state equality checks and add sanitized phase diagnostics.
The remaining failures, if any, require individual investigation; a new full
CI run is required before making a fleet-wide claim.

## Second audit and composed candidate: 2026-11-25

Run 45480897299 completed all 74 mirrors, with 60 PASS and 14 FAIL. All failures occurred at teacher-state: a real structured wire event was observed, the host was connected/hydrated and authorized to write, but its accepted trainer state was null. This is evidence of a common initial-state problem, not proof of 14 distinct adapter defects. #753 now contains a bounded recovery candidate for an explicitly empty authoritative snapshot. #752 has been merged and adds the 75th registered mirror. This draft is temporarily stacked on the exact #753 candidate 58f2071e4405f1920d720e5e4b4dd32f73ad340c, for a real fleet run against the combined code. Do not merge this draft into the reconnect branch; after #753 release, retarget to main, compare tree/delta and rerun applicable gates. No production pupils or credentials used.

## Third fleet result

Run 45532175617: 75 checked, 74 PASS, 1 FAIL (negative-numbers-line, handoff). All remaining initialization cases passed. #753 specialized gates 22/22. #756 isolates a deterministic adapter class-serialization inconsistency and adds targeted tests; the full fleet now validates that candidate. Exact temporary base: 322c4c29e24e9315ec0d631544abb80587356710. This is a validation stack, not a release authorization; merge #753 and #756 only through their own reviewed gates, then retarget this draft to main and revalidate.
