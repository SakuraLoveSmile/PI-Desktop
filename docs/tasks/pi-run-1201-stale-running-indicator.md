# PI-RUN-1201 — Clear the running indicator after a settled Goal

Status: 待体验. Tier T1. Target: main.
Original candidate base: `82dea8dd3345` on main. Integration base: `5284b6507`.
Branch: `fix/20261201-pi-run-1201-stale-running-indicator`.
Worktree: `20261201-fix-pi-run-1201-stale-running-indicator` under the registered project worktree root.

## Incident and reproduction

The installed 0.15.30 client showed Working for 4 minutes 31 seconds.
The Host recorded both the Goal and the follow-up turn as complete. The session
had zero running turns when inspected. The original renderer event sequence was unavailable.

An isolated reproduction starts with a cached running Goal, completes its turn
and an ordinary follow-up, then restores the session. The Host returns an empty
approval queue and a completed execution in session history. In the baseline
renderer, restoring from the cached checkpoint reactivated the indicator.
The live Goal settlement notification also lacked a subscription in the chat
state path.

## Candidate

- Reconcile the checkpoint with the Host's session-specific history on selection
  and Goal execution changes. Keep pending approvals authoritative for approval
  UI and mode. Older Host responses without history remain supported.
- Track when a plan alone set the running flag. A real turn takes ownership on
  start, so a past Goal's settlement can release its own flag while preserving
  the next turn's indicator. Ignore an active snapshot that straddles a newly
  completed turn.
- Add six renderer store regressions and two observable assertions in the
  Electron transcript suite. Update the component and E2E specifications.
  The change stays within the renderer and preserves the storage and IPC contracts.

## Candidate validation

Desktop shared packages were rebuilt from this worktree's 0.15.30 sources.
Electron used isolated test data. Plan UI used its local model fixture. The
user's running app and real providers were excluded from testing.

| Check | Observed result |
| --- | --- |
| Desktop regression selection | 135 passed, including six new Goal cases. The cached checkpoint and stale-read regressions were observed failing before the fix. |
| Desktop TypeScript and Electron Vite build | Passed. |
| Electron transcript render | Passed. All 153 status lifecycle assertions passed. A completed Goal report remained visible without a Working row after restoration. A new live turn retained its Working row when the old Goal was refreshed. |
| Host Plan E2E | 15 passed, 3 skipped by the suite (late expiry, genuine shell change, missing-shell fallback). Used the standalone installed 0.15.30 Host binary with isolated data. |
| Plan UI E2E | All 9 required cases passed twice with the isolated local model, including the final uninstrumented run. The real Host settled the converted Goal as blocked, and after reopening the session its transcript retained the Plan card with no running row. The script now opens Activity, checks the session's Plan and selected model/provider, and reaches Settings through the Composer model menu. The previous failure used the Overview selector removed by main commit a30f301ce. |
| Static and documentation checks | Test quality, agent policy, E2E catalog, docs, PR base and whitespace checks passed. |
| Original renderer trace and real-provider E2E | NOT RUN. The incident's renderer event sequence was unavailable. Live inference was outside the test scope. |

[PR #126](https://github.com/SakuraLoveSmile/PI-Desktop/pull/126) integrates
the fix with the Team workbench from PR #127. On that base the transcript
fixture must supply the Team group to the Activity rail and assert that it
displays its working member separately from sub-agents. The previous fixture
passed a removed prop. The production Goal fix is unchanged by this integration.
The isolated Plan UI run also timed out waiting for an animation frame
when revealing sidebar rows. Reading the rows in a separate DevTools call
retains the selection and idle-state assertions. All nine cases passed on the
integration base.
