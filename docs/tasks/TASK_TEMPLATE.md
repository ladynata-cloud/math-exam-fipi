# MathExam task specification

Copy this file to a new repository-relative task document for every independent
task. One independent task maps to one specification, one branch, and one PR.

## Identity

- Task:
- Owner:
- Date:
- Base branch:
- Base SHA:
- Planned branch:
- Review level: `SMALL` / `MEDIUM` / `HIGH` / `NEW_ARCHETYPE`
- Related issue or ADR:
- ADR status, if applicable: `Accepted` / `Proposed` / other

## Goal

Describe the user or product outcome in one short paragraph.

## Context and evidence

List verified facts, existing code or documents, and relevant ADRs. Treat only
an ADR with `Status: Accepted` as an architectural source of truth. Treat a
Proposed ADR as advisory unless a decision from it is fixed by a separate
approved scope. Establish implemented B1/B2 behavior from code, gates, and
production evidence rather than an assumed ADR status. Separate facts from
assumptions and model suggestions.

## Approved scope

### In scope

-

### Out of scope

-

### Files or areas that must not change

-

## Acceptance criteria

- [ ]

### Trainer design and learning (grades 1–11, when applicable)

- [ ] Use the [trainer mechanics standard](../TRAINER_MECHANICS.md). Choose the learner actions and explain changes within a series. Name the decision left to the learner, likely and ambiguous errors, the next question, how help is recorded and the independent follow-up. Identify the applicable checks.
- [ ] Describe the grade, the first screen and what makes MathExam recognizable
  without its logo. Specify the action, visible response, discovery and replay.
  Who would show this to whom, and why?
- [ ] Plan a short demo from a direct link with no personal data or answer
  revealed in advance. Capture the first screen and the change. Check the
  course route where applicable. Follow the [design standard](../TRAINER_PRESENTATION_PRINCIPLES.md).
- [ ] Specify the new independent task and record a separate
  [learning assessment](../MATHEXAM_LAB.md).
- [ ] Plan for [translation](../../AGENTS.md#готовность-тренажёров-к-переводу)
  in new trainers and the parts being reworked. Identify the Russian messages,
  their parameters and the learning intent to preserve. Describe how to swap
  test text during an attempt and check layout, state and grading.

## Checks and gates

- Required tests:
- Required static checks:
- Manual checks:
- Final gate marker:
- Checks intentionally not run and why:

## Review plan

- Review-level rationale:
- Trainer design consultation applicable: yes / no, with reason. Follow the
  [consultation workflow](../TRAINER_CLAUDE_CONSULTATION.md) for new trainers or
  substantial learning-sequence/interaction changes.
- Before implementation: learning question, supplied material, provider/model,
  date/source, recommendations and decisions; or explicit unavailable/not-run
  status. Do not record a design discussion as release approval.
- Ready-result review: mathematical/technical verification, pedagogical
  validation, evidence supplied, remaining real-learner questions.
- External review required: no under the standing owner policy, unless the
  owner specifically requests it for this task; cite any such request
- Sanitized handoff constraints:
- Required provenance if external review is used: provider, PR, base SHA, head
  SHA, verdict, and verifiable source or timestamp.

An approval marker written in this specification is an instruction placeholder,
not evidence that an external review occurred.

## Risk and rollback

- Main risks:
- Rollback plan:
- Data or compatibility considerations:

## Permissions

- `START` granted by owner in the current task conversation: yes / no
- Branch creation allowed: yes / no
- Local commits allowed: yes / no
- Push allowed: yes / no
- Draft PR allowed: yes / no
- Release authorization: [standing owner policy](../OWNER_RELEASE_AUTHORIZATION.md)
  for requested/approved work, or a later explicit narrower owner instruction
- Merge allowed: **yes after applicable checks under that policy**
- Auto-merge: prefer controlled squash-merge after exact-base/head verification
- Deployment allowed: **yes for the approved task after checks, then verify live**

Copied approval markers do not start unrelated work or prove external review.
The committed standing policy is an authorization source, not a provider verdict.

## Execution record

- Actual branch:
- Actual base SHA:
- Actual head SHA:
- PR:
- Commits:
- Tests passed:
- Tests failed:
- Tests not run:
- Scope deviations:

## Required handoff

```text
EXECUTIVE STATUS

Task:
PR:
Base:
Head:
Gate:
Tests:
Failures:
Not run:
Scope deviations:
Recommendation:
Next user decision:
```
