# PI-UI-1202 — Match the conversation composer to the approved prototype

Status: 待体验. Tier T1. Target: main. Base: e7d42c3c2.
Branch: fix/20261202-pi-ui-1202-composer-fidelity.
Worktree: fork-pi-desktop/20261202-fix-pi-ui-1202-composer-fidelity under the registered worktree root.

## Scope and baseline

The approved local composer-menus.html is the visual reference. The previous client clipped reasoning levels, used heavier alias pills and different card insets, input height, Goal typography, menus and form surfaces. Its interrupted Goal disappeared immediately. The user explicitly approved retaining interrupted progress. The source prototype SHA-256 is 59162427ad793da373b6ce0ae8b5efd1743efc66e4ce2941f35bbbc209902239.

## Implementation

- Matched the input card, toolbar, persistent workspace row, responsive wrapping, menu widths, nested forms and Goal timeline to the prototype. All model names retain a readable effort label, including narrow columns. The ordinary slider remains editable and supports dragging and keyboard input. The local Magpie override uses its actual effort ladder in a read-only segmented meter.
- Interruption retains the last known counts, ordered steps and a neutral interrupted marker. The execution stays interrupted. Current execution ownership, report navigation and completion behavior are covered in the Goal renderer checks.
- The model list retains actual capability icons and context capacity. The usage panel exposes the existing turn total and request cache hit rate in addition to the prototype fields, which adds one row in the paired example.
- Changes live in the chat composer components and styles, Goal presentation, the Magpie effort adapter, locales, UX/E2E specs and their regression coverage. The whole-window worktree fixture binds the isolated project to its owning session, as the real workspace picker does.

## Visual review

- The [narrow Goal comparison](../../.github/pr-assets/composer-fidelity/goal-comparison.png) shows the prototype on the left and the Electron capture on the right. The interactive review is at the same local design URL in visual-review/对话框视觉验收.html. The prototype and previous review are preserved. The page opens on the narrow Goal and supports side-by-side, opacity overlay and native-size images. Candidate source fingerprint: 393f890b77c2. Main built stylesheet SHA-256: a6460d9d471bce9e7fc722d5c6d02b57800b8331fb25a3178739c5d374ef3ddd.
- Captured 17 matched prototype/Electron pairs at the same chat width, DPR 2 and bottom crop, plus five Electron-only states (light variants, a long model list and the local override). These use production React components, built styles and isolated Host inputs. Three additional complete chat-window captures show the expanded Goal, model picker and nested worktree form in context.
- All 17 card edges and widths and the corresponding menu widths matched within 1 CSS px. At a 400px chat width the card is 382px wide with 9px margins on both sides. The title and current step wrap on the same words; the highlighted step is within 1 CSS px vertically. All 22 scenes keep their toolbar inside the available width and show the full effort level.
- Opened the review in Chromium, decoded all 39 scene PNGs and all three complete-window captures, and verified the scene selector, overlay endpoints and opacity control. Detailed frame measurements and source images sit beside the review page.

## Verification and delivery

- Desktop and locale TypeScript checks, desktop renderer build, 326 focused tests and 32 locale tests passed. Model selection, the 42-case slider geometry sweep, native drag/keyboard, rollback, reduced motion and interrupted Goal scenarios passed in Electron.
- Three-column layout passed 222/222 checks. The standard transcript renderer passed, including 225 session integration checks. A further scoped full-window capture completed for all three requested views.
- An optional wider screenshot sweep stopped on the separate Skills suggestion header hover assertion before it could finish. The composer-specific captures above were verified independently. The existing assertion was retained.
- Style tokens, agent policy, shrink-only source-test budget (7,880 assertions/extractions), Biome, whitespace, 95 English/Chinese spec pairs and 684 documentation pages passed. Tests that encoded the old dimensions or immediate disappearance of interrupted progress were updated to check the approved behavior. Rendered geometry and interaction checks replace superseded source-text assertions.
- The request worktree is retained while the draft PR is under review. Installed-client upgrade, release, merge and user visual sign-off: NOT RUN.
