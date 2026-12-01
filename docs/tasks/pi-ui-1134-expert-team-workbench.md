# PI-UI-1134 — Expert Team workbench

Status: 等待用户并排签字. Tier: T1, renderer only.
Target: `origin/main` at `82dea8dd3` (v0.15.30).
Branch: `feat/20261201-pi-ui-1134-expert-team-workbench`.
Worktree: `20261201-feat-pi-ui-1134-expert-team-workbench` under the registered project root.
Numbering: PI-UI-1134 / D656 were free on `origin/main` (`docs/tasks/` stops at 1133; `decisions-log` stops at D655).
Design package: `docs/design/expert-team/2026-12-01/` (SPEC.md, 50 target frames, canvas, fixtures, inventory, tools, compare).

## Scope

The Team tab becomes one workbench (header, attention strip, progress, members, tasks),
the launch review becomes one confirm view with a merged route chip, the activity rail
merges its two Team groups into one 专家团 group, and the chat status lane carries one
attention card instead of the ghost line. Renderer only: no Host, IPC, shared type,
SQLite or protocol change.

## Decisions

The design package decisions OD1–OD10 are applied as written (D656 records them). The
package-internal contradictions found during the build are listed in the PR body as
numbered questions; each names both SPEC lines and the reading the frames support.

## Evidence

- Structural assertions S-01…S-14 and S-19: `team-workbench.test.mjs`, `team-workbench-status.test.mjs`.
- S-15 and the review half of B-03/B-04: `team-review-view.test.mjs`.
- S-16, B-08, B-09: `team-rail-group.test.mjs`.
- S-17, S-21, B-02 (pure part): `team-attention-card.test.mjs`, `team-member-tab-header.test.mjs`.
- S-18 component part: `team-status-glyph.test.mjs`; B-12: `team-visual-phase.test.mjs`.
- S-18 reduced motion and S-20: `scripts/e2e-team-fidelity.mjs` (E2E-TEAM-fidelity-frames).
- Frames: `.review-evidence/team-fidelity/` (gitignored) and a copy under the package's `impl/`;
  the panel frames reproduce every target height exactly; see the PR body for the pixel verdicts.

## Remaining

- The user's side-by-side sign-off (SPEC §10.5) is the only open acceptance step.
- The i18n catalog repair for two collateral keys is pending in the same worktree; the
  locale commit follows that repair before the branch is pushed.
