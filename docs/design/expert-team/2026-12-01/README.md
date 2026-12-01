# Expert Team redesign: fidelity package

This is the design package for the PI-Desktop Expert Team UI redesign (PI-UI-1134 / D656, provisional). It was built on 2026-12-01 from the canvas shown on 2026-11-28, and the build must reproduce it exactly. Every element is either visible in a frame or written in `SPEC.md`. Anything else is not part of the design.

## Read in this order

1. `SPEC.md`, all of it. It is the contract: rules, fidelity checklist, copy, derivation rules, decisions, test assertions and the definition of done.
2. `frames/target/`: 50 PNGs at DPR 2, at the exact widths the UI is built for.
3. `canvas/reference.html`: the same design, live and offline. Open any state with the deep links in SPEC §0. Appending `#<SPEC-ID>` (for example `#W-MEM-ROW`) outlines every element with that ID.
4. `fixtures/canvas-data.json` holds the data every frame shows. `inventory/inventory.json` holds every element's text, box and font per frame.

## Contents

| Path | What it is | Goes into the repo copy |
|---|---|---|
| `SPEC.md` | Fidelity spec | yes |
| `README.md` | This file | yes |
| `.gitignore` | Keeps `impl/` and `frames/rerender/` out of commits | yes |
| `canvas/reference.html` | Standalone canvas, no network access | yes |
| `fixtures/canvas-data.json` | Fixture data, identical to the data inside the canvas | yes |
| `inventory/inventory.json` | Element inventory for each frame and state | yes |
| `frames/target/*.png` | 50 target frames | yes |
| `tools/render-targets.mjs` | Re-renders targets and inventory with headless Chrome; `--check` verifies data and frame heights | yes |
| `compare/compare.html` | Side-by-side review of target and implementation frames | yes |
| `frames/annotated/*.png` | 9 annotated overviews; `cur.*` reconstructs today's UI and is not authoritative | no |
| `HANDOFF.md` | The task for the executing harness (Chinese, local paths) | no |
| `impl/` | Implementation frames captured during the build | no, local only |

The repo copy lives at `docs/design/expert-team/2026-12-01/` (decision OD10).

## Rules

The order of authority is SPEC, then the frames, then the canvas. Do not invent anything and do not leave anything out. If a case is not covered, record it as a numbered question and leave that case unbuilt. Green tests do not mean the work is done; done means every condition in SPEC §10 holds, the last being the user's sign-off after the side-by-side review.

## Reviewing a build

1. Capture the implementation frames as SPEC §11 describes. Use the same names as `frames/target/` and put them in `impl/` beside `frames/`.
2. If the implementation was captured on a machine other than the one that rendered the targets, run `node tools/render-targets.mjs --check` there first. It must report no problems. Then run `node tools/render-targets.mjs` and open `compare/compare.html?targets=rerender`, which compares against `frames/rerender/` so both sides share fonts and anti-aliasing. Re-rendering changes rasterization only. A height change is a layout problem to report.
3. Open `compare/compare.html` in Chrome. It has four modes: side by side, slider, difference (black means identical) and blink. Give every frame a verdict and a note, then paste the generated summary into the PR body.

## Stand-ins

These canvas elements stand in for real ones: pixel avatars, sample names and text, model display names, the chat dispatch card body and the member tab transcript. SPEC §0 lists what replaces each one. Everything else is literal: tokens, sizes, spacing, icons, copy, order and visibility rules.
