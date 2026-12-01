# PI-1201 — Show the Magpie agent's reasoning effort

Status: 待体验

Original base: `5284b6507`. Branch: `fix/20261201-pi-1201-magpie-effort`. The request branch targets `main`. Retain the dedicated worktree for review and remove it after merge verification.

## Change

The installed Plus 0.15.30 composer showed the saved high level while Magpie configured max. A model default cannot override a saved session or reflect an external change while the window is open. The user authorized a parameterless read-only desktop IPC on December 1, 2026 (T2). Electron main returns the Plus agent's configured level from the local integration. The chat model picker presents it on the active plugin route and restores its ordinary slider and local choice when the override clears. See [the display decision](../adr/magpie-effort-display.md).

## Verification

- Built the JS workspace and final desktop candidate. Desktop typecheck and the test-quality gate passed.
- Nineteen targeted Node tests passed (Magpie settings, provider IPC and Composer model menu). The offscreen Electron picker suite covered a saved high session, a new draft, max to low on refocus, clearing the override, provider switch and unchanged local preference.
- In the full macOS desktop build with an isolated profile and the installed 0.15.30 host, the production IPC returned max from the machine's Magpie settings. The new-task composer showed Magpie · max. Opening the seeded saved-high conversation through the application's search showed the same chip, a read-only Magpie level in the menu and no slider.
- NOT RUN: Windows, Linux, installer and release in the original local verification. The existing install still runs its shipped build. No live inference was required.

## PR verification

[PR #128](https://github.com/SakuraLoveSmile/PI-Desktop/pull/128) exposed an ADR catalog failure and desktop test coverage gaps. The ADR now uses the required headings and index row. The two provider handler fixtures reject access to Magpie settings during unrelated model operations. While Pi is visible, each completed Magpie read schedules the next background refresh. The Electron picker regression now also changes the gateway setting without refocusing Pi and waits for the chip to update.
