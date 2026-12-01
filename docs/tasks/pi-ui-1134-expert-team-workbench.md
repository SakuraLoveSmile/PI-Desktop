# PI-UI-1134 — Expert Team workbench

Status: 已验收 (user signed off the side-by-side review on 2026-12-01). Tier: T1, renderer only.
Target: `origin/main` at `82dea8dd3` (v0.15.30).
Branch: `feat/20261201-pi-ui-1134-expert-team-workbench`.
Worktree: `20261201-feat-pi-ui-1134-expert-team-workbench` under the registered project root.
Pull request: [#127](https://github.com/SakuraLoveSmile/PI-Desktop/pull/127).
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


## Fidelity review (side by side, `compare/compare.html`)

Verdicts after the second pass, over the 50 frames of SPEC §11:

| Frames | Verdict | Note |
| --- | --- | --- |
| panel-360, panel-360-hover, panel-360-expanded, panel-414, panel-360-scale125 (26) | match | heights equal to the target; strong-pixel difference is font anti-aliasing only |
| rail (10) | match | heights equal to the target |
| member-tab (6) | match | the header now carries its own stylesheet and the frame's 24px second row (115px, equal to the target) |
| chat.review (2) | match | no dispatch body in this state |
| chat.run, chat.pause, chat.done (6) | explained | the dispatch body is the shipped `TeamDispatchCard` (SPEC §0 stand-in rule), six pixels taller per card than the canvas sketch; content, avatar, glyph and status word match |

Defects found in the first pass and closed before this verdict: the member tab header drew unstyled,
the 125% frames put member names five pixels left of the lead row (avatars did not follow
`--font-scale`), and the chat frames drew a hand-made dispatch stand-in. Member portraits are now
the design's generated identicon seeded by the routing handle (approved 2026-12-01), so the
avatar difference is gone from every frame.


## Gates (run in this worktree)

| Gate | Result |
| --- | --- |
| `pnpm build:js` | pass |
| `pnpm --filter @pi-desktop/desktop typecheck` | pass |
| `pnpm --filter @pi-desktop/desktop test` | 4685 tests, 4681 pass, 0 fail, 4 skipped |
| `pnpm --filter @pi-desktop/i18n test` | 32 pass |
| `pnpm lint` | pass (biome + style tokens) |
| `node scripts/check-test-quality.mjs` | pass, budget 7958 → 7946 (shrink only) |
| `pnpm check:e2e-catalog` | pass |
| `pnpm docs:check` | pass (95 pairs, 677 pages) |
| `git diff --check` | pass |
| `node scripts/e2e-team-fidelity.mjs` | 50/50 frames; 44 heights equal to target, 6 chat frames explained by the real dispatch card |
| `node scripts/e2e-team-review-ui.mjs` | pass (chip → popover → select path) |
| `node scripts/e2e-team-run-limits-ui.mjs` | pass |
| `node scripts/e2e-session-activity.mjs` | NOT RUN: needs the Rust Host sidecar (`sessionSummary.get`); this worktree has no `cargo build` output |
| `node scripts/e2e-transcript-render.mjs` | NOT RUN: same Host sidecar dependency |
| `verify:ui:*` | NOT RUN by policy |

## Remaining

- The user's side-by-side sign-off (SPEC §10.5) is complete: 44 frames match and the six chat
  frames are explained by the shipped dispatch card.
- The branch is not pushed and no PR is open: that needs the user's explicit request.
