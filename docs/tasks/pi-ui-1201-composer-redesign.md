# PI-UI-1201 — Composer and Goal timeline

Status: 待体验. Tier T1. Target: main. Base: 82dea8dd3.
Branch: feat/20261201-pi-ui-1201-composer-redesign.
Worktree: fork-pi-desktop/20261201-feat-pi-ui-1201-composer-redesign under the registered worktree root.

## Implementation

- The independent workspace row retains the project, location, available branch and usage during a run. Location and branch popovers describe project-scoped restrictions while keeping checkout mutations gated.
- Composer popovers and nested forms share a title, close control and theme surface. Nested forms keep their back control. Search arrow navigation moves into the filtered options.
- Focus reveals platform-specific shortcut keycaps under the short running placeholder. Empty running drafts show a high-contrast circular Stop.
- The native reasoning range follows the approved dsh-codex-effort-slider 1.1.9 visual reference, with a 28px thumb, real model stops, and blue/violet fill. Keyboard selection, pointer drag, optimistic commits, rollback and reduced motion remain supported.
- Goal progress opens on an ordered timeline, with a real fraction, a highlighted current step and distinct pending, completed and failed states. A compact summary retains the current step on collapse. The proposal text stays in the contract.
- Main ownership is in ComposerWorkspaceContext, ComposerMenuHeading, ThinkingLevelSlider, GoalProgressBar, the Composer input and scoped styles. All nine locale catalogs and the English/Chinese component and E2E specs were updated. There are no protocol or persistence changes.

## Verification

- Desktop and locale TypeScript compilation, Electron renderer build, style tokens, agent policy and test-quality checks passed. Both documentation checks passed (95 locale pairs, 675 pages).
- Targeted desktop tests: 293 passed. i18n: 32 passed.
- Isolated Electron: composer-thinking-layout (native pointer, keyboard, geometry, rollback and reduced motion), composer-mode-menus, composer-model-selection, goal-team-renderer-ui (19 scenarios), and transcript-render (including 224 session integration checks) passed. Nested branch Close and focus from search into results are exercised through the actual controls.
- Scheduled editor: real isolated Electron, Host and local model fixture exercised the shared picker and persisted the selected level. The fixture also passed creation, edit, runs and deletion.
- Inspected actual rendered dark and light composers, the high effort picker, a running branch menu and a nested creation form with synthetic data. Images are in the ignored worktree evidence directory and copied to the original design review folder.
- Updated obsolete fold, tick-label and Goal-description expectations to assert the approved visible behaviors. Converted superseded source-pattern assertions to render/interaction checks and removed their allowances from the shrink-only inventory.
- The optional bulk screenshot gallery stopped on the separate sidebar Skill-suggestions hover check. Its pointer target was covered by the suggestions flyout. The standard transcript suite and the five focused review captures passed.
- PR #125 exposed a default-picker test coupled to the spelling of the shared menu selector. Moved the focus checks into the existing settings-models-usability Electron suite. With the saved default behind another option, opening the picker focuses the saved model and Escape returns focus to the trigger. All nine fixture scenarios passed locally, including the picker flow in English and Simplified Chinese.

## Delivery

[PR #125](https://github.com/SakuraLoveSmile/PI-Desktop/pull/125) targets main. Integration with base `5284b6507` exposed a stale Team member fixture in the transcript suite. The rail test now mounts the Team section from PR #127 and checks that its members appear separately from sub-agents. The composer, Goal, transcript, settings picker and scheduled task Electron suites passed locally against the combined changes. [PR checks](https://github.com/SakuraLoveSmile/PI-Desktop/pull/125/checks) track hosted verification. Installer and release verification: NOT RUN.
