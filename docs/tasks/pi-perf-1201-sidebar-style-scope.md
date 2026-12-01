# PI-PERF-1201 — Sidebar style invalidation

Tier T1. Base `82dea8dd3` on `origin/main`. Request branch
`fix/20261201-pi-perf-1201-sidebar-style-scope`, dedicated worktree
`20261201-fix-pi-perf-1201-sidebar-style-scope`. Status: 待体验.

On 0.15.30, opening the left sidebar beside a 90-message table-heavy chat
restyled 8,442 and 8,245 elements in the same input task. Across six opens,
the median worst frame gap was 67.7 ms. Limit the fix to shell state
selectors and chat width-transition timing. Preserve dock animation, keyboard
focus, reduced motion, recovery controls and work-panel exit presentation.

The shell now exposes its mounted splash phase, recovery surface and work
panel directly to window chrome CSS. Only the transcript, home stack and
composer select their width-transition timing when the sidebar toggles.

## Local validation

The baseline and fixed builds used the same synthetic conversation, with 31
tables and 7,931 chat elements mounted, five sidebar rows, and a 1200 × 800
window on macOS with Electron 43.6.0. The production renderer received six
mouse clicks on the real open button in each run. Style time is cumulative
over the sampling window. An additional open supplied the trace in each build.

| Metric | 0.15.30 baseline | Fixed worktree |
| --- | ---: | ---: |
| Median worst frame gap per open | 67.7 ms | 11.1 ms |
| Range of worst frame gaps | 66.0–72.7 ms | 9.3–12.3 ms |
| Median cumulative style recalculation | 65.1 ms | 8.2 ms |
| Largest style pass, affected elements | 8,442 | 186 |
| Slowest style pass in the trace | 31.6 ms | 1.0 ms |

- Electron layout suite passed all 222 reported checks. Additional rendered
  assertions checked macOS splash visibility and exit, recovery control
  layering, computed width motion in both directions, and style invalidation.
  With 2,048 probe descendants, the largest recalculation touched 258 elements.
- All 64 targeted unit tests passed. Desktop TypeScript, the renderer and host
  builds, style tokens, test-quality budget, scenario index, and PR base passed.
- Local tests used isolated profiles and fixture data. NOT RUN locally:
  Windows, Linux, and installed-client testing. The pull request tracks hosted CI.

The review target is `main` in the project fork. Keep the request worktree
through review and clean it up after an authorized, verified merge.
