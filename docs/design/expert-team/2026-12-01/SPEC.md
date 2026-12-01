# PI-Desktop Expert Team redesign: fidelity spec

- **ID:** PI-UI-1134 / D656 (provisional). PI-UI-1131 / D655 now belong to context insights. Re-check `docs/tasks/` and `docs/spec/08-meta/decisions-log.md` on `origin/main` before use.
- **Status:** canvas shown 2026-11-28; package locked 2026-12-01; build not started
- **Base:** `main` 82dea8dd3 (v0.15.30). The team UI code is unchanged since the canvas base 59db935ce.
- **Tier:** T1, renderer only

This file defines what the finished UI looks like. It works as a contract: every row is either visible in a frame or written here.
`HANDOFF.md` defines how to deliver it: worktree, commits, tests, E2E.

---

## 0. Rules of this spec

1. **Authority.** SPEC.md first, then `frames/target/*.png`, then `canvas/reference.html`, then any earlier chat text. If two sources disagree, stop and report it. Do not pick one yourself.
2. **No invention.** An element that is in no frame and in no row of this spec is not built. This covers controls, labels, badges, tooltips, dividers, colors and animation (§8).
3. **No omission.** Every element in a frame is built, including the run-limit line, the hover action, the "还有 N 条" toggle and the empty-state lines.
4. **Every ambiguity has a numbered decision (§9).** If you meet a case that no row covers, do not improvise. Add a numbered question to your report and leave that case unbuilt until it is answered.
5. **Tests come from this spec.** Structural tests are derived only from §4 and §7. A test that asserts something the checklist does not contain is a defect, even if it passes.
6. **Green tests do not mean done.** Done is defined in §10 and ends with the user's side-by-side sign-off.

**Literal and stand-in.** Tokens, sizes, spacing, icons, copy, order and visibility rules are literal. The following are stand-ins:

| Stand-in in canvas and frames | Real implementation |
|---|---|
| Pixel avatars drawn by the canvas | Not a stand-in: the canvas drawing is the final style. The shipped `PixelAvatar` generates the same 5×5 mirrored identicon from the member's routing handle at the same sizes (D656, amended 2026-12-01). |
| Sample names, subjects, reason text, lead chat messages | Live data (fixture for frame capture: `fixtures/canvas-data.json`) |
| Model display names ("Claude Sonnet 4.5") | The name the composer's model control shows for that model (FD13) |
| Chat dispatch card body | The existing `TeamDispatchCard`; only the glyph is new (§4.8) |
| Member tab body ("成员会话记录（不变）") | The existing transcript, unchanged |

**Canvas deep links.** `canvas/reference.html?view=new&state=run&theme=dark&notes=off&w=360&scale=1#W-MEM-ROW` opens a state and outlines every element with that spec ID. Parameters: `view` cur|new, `state` run|review|pause|done|edge, `theme` dark|light, `notes` on|off, `w` 360|414, `scale` 1|1.25, `frame` panel|rail|chat|mtab (one frame, no chrome), `hover=1`, `expand=1`. `?dump=1` appends a JSON inventory of every `[data-spec]` element (text, box, font). `inventory/inventory.json` is that output for all frames.

---

## 1. Scope

**Surfaces**

| Surface | Today | After |
|---|---|---|
| Work panel → 团队 tab (`TeamWorkPanelSurface` → `TeamPanel`) | Header, run-limit box, overlap banner, launch review, 团队花名册 cards, 进展 (5 rows), board sub-view, inner member/task detail views | Workbench (§4.1–4.5); "Confirm the team" view while a review is pending (§4.6) |
| Activity rail | 团队任务 group + 团队成员 group | One 专家团 group (§4.7) |
| Chat transcript | Ghost line 「等待团队确认 ›」 in the runtime status lane | Attention card for review and pause (§4.8) |
| Chat dispatch cards | Status word only | Shared glyph before the status word |
| Member tab header / task tab header | `IconLoader` / own glyphs | Shared glyph. The member tab adds a model · context line (§4.9). |

**States drawn:** run, review, pause, done, edge (stress: stale data, 2 failed tasks, 1 failed member, an overlap, the soft limit, 10 active tasks, a cancelled task, a provisioning member). Also hover (member row) and expanded (attention strip).

**Not in scope:** panorama, team settings page, left sidebar, Host/IPC/shared types/SQLite, lead-only flow beyond FD16.

---

## 2. State matrix

✓ = shown, — = absent, (n) = count in the fixture. "Undrawn" columns are text rules only; their rows say which decision covers them.

| Block | run | review | pause | done | edge | Undrawn cases |
|---|---|---|---|---|---|---|
| Header (W-HDR) | ✓ 运行中 · 负责人等 2 位成员 | ✓ 等待你确认阵容 | ✓ 已暂停 | ✓ 已完成 | ✓ (truncates at 360) | loading: header + existing loading state (FD17) |
| Attention strip (W-ATT) | ✓ failed, overlap | — | ✓ paused, failed, overlap | — | ✓ 3 of 6 + 「还有 3 条」 | stopping (FD5) |
| Progress bar + legend | ✓ | — | ✓ | ✓ | ✓ | no tasks: hidden (FD17) |
| Run-limit line | ✓ | — | ✓ | ✓ | ✓ | limits null: hidden; disabled: `team.runLimitDisabled` (FD3) |
| Members (lead + rows) | ✓ (5) | — | ✓ (5) | ✓ (5) | ✓ (6) | no members: lead row + `team.emptyRoster` (FD17) |
| Tasks (groups) | ✓ attention 1, active 2, waiting 3, completed 1 closed | — | ✓ active label 已暂停 | ✓ completed 7 open | ✓ + search + cancelled 1 closed | no tasks: `team.noTasks` (FD17) |
| Confirm view (R-*) | — | ✓ | — | — | — | errors and saving states (FD18) |
| Rail group (A-*) | ✓ | ✓ review row only | ✓ | ✓ | ✓ | no team session: group absent |
| Chat card (C-CARD) | — | ✓ review | ✓ paused | — | — | review and paused both true: review only (FD28) |
| Member tab header (M-*) | ✓ | — | ✓ | ✓ | — | — |

---

## 3. Tokens and metrics

All sizes are CSS px at `--font-scale: 1`. Type uses `--text-*` tokens. Row heights, icon boxes and avatars scale with `--font-scale` like the existing components. Colors are `--ds-*` tokens from `apps/desktop/src/styles/tokens.css`. Never paste a hex value.

### 3.1 Shared

| Item | Value |
|---|---|
| Horizontal gutter (panel and rail content) | 16 |
| Status dot (header, members) | 6×6, round |
| Avatar status dot | 6×6, ring `box-shadow: 0 0 0 1.5px var(--ds-bg-primary)`, offset −2/−2 at the bottom-right |
| Icons | Lucide through `components/icons.tsx`, stroke 1.75, default 16, scaled with font |
| Tone tints | error `color-mix(in oklab, var(--ds-error) 10%, transparent)`; warning `color-mix(in oklab, var(--ds-warning) 12%, transparent)` (same pattern as `.team-warning-box`); accent `color-mix(in oklab, var(--ds-accent) 7%, transparent)` |
| Primary small button | existing `Button size="sm" variant="primary"` (padding 4×10, `--text-xs` 500, radius `--radius-sm`; measures 24 tall). Do not restyle. |
| Text action | `--text-sm`, `--ds-text-secondary`, no frame, hover `--ds-text-primary` |
| Focus | existing focus ring (2px `--ds-accent`, offset 2) on every interactive element |

### 3.2 Shared status glyph (one component everywhere)

| Visual state | Glyph | Color |
|---|---|---|
| in_progress | spinner: 11×11, 1px `currentColor` border, right side transparent, `1s linear infinite`; static under `prefers-reduced-motion` | `--ds-accent` |
| completed | `IconCircleCheck` 16 | `--ds-success-ink` |
| failed | `IconCircleX` 16 | `--ds-error-ink` |
| blocked | `IconCircleDashed` 16 | `--ds-text-muted` |
| pending | `IconCircle` 16 | `--ds-text-muted` |
| cancelled | `IconCircleSlash` 16 | `--ds-text-muted` |
| paused (in_progress while the team is paused) | `IconCirclePause` 16 | `--ds-warning-ink` |

The glyph sits in a 16×16 box. Its accessible name is the task status label (`team.taskStatus.*`, or `team.pausedBadge` when paused).

| Member phase dot | Color |
|---|---|
| running | `--ds-accent` |
| paused (running while the team is paused) | `--ds-warning` |
| idle, provisioning | `--ds-text-muted` |
| completed | `--ds-success` |
| failed | `--ds-error` |

| Progress segment / legend swatch (this order) | Color |
|---|---|
| 完成 completed | `--ds-success` |
| 进行中 in_progress | `--ds-accent` |
| 已暂停 paused | `--ds-warning` |
| 失败 failed | `--ds-error` |
| 等待 blocked + pending | `--ds-border-strong` |

### 3.3 Work panel (measured from the canvas; `inventory/inventory.json` has every box)

| Element | Metrics |
|---|---|
| Header | min-height 48; padding 0 16; gap 8; bottom 1px `--ds-border-subtle` |
| Header icon / title | `IconUsers` 16 primary; title `--text-base` / 500 / primary |
| Status line | dot + text gap 6; `--text-sm` `--ds-text-secondary`; `flex: 1; min-width: 0`; text truncates |
| 全景 | `IconWorkflow` 14 + text, gap 4; padding 4×6; radius `--radius-2xs`; hover `--ds-bg-hover` |
| More | 28×28; radius `--radius-2xs`; `IconMore` 16 `--ds-text-muted` |
| Attention strip | margin 12 16 0; padding 8×10; radius `--radius-sm`; items gap 6; item gap 8; text `--text-sm`; sub `--text-xs` `--ds-text-secondary`, at most 2 lines |
| Progress block | padding-top 14; bar 6 tall, radius 3, segment gap 2, track `--ds-bg-hover` |
| Legend | margin-top 8; `--text-xs` `--ds-text-secondary`; swatch 6×6 radius 2; gap 4 (swatch-text), 4×12 (items); wraps |
| Run-limit line | margin-top 6; `--text-xs` `--ds-text-muted` |
| Section heading | padding 16 16 6; `--text-sm` `--ds-text-secondary`; count right-aligned, `--ds-text-muted`, tabular (39 tall) |
| Member row | min-height 44; padding 4 16; gap 10; name `--text-md` primary; detail `--text-sm` muted; phase `--text-xs`, tabular |
| Avatar / lead tile | 20; lead tile radius `--radius-3xs`, `--ds-bg-active`, `IconUsers` 12 `--ds-text-secondary` |
| Hover (member row) | full-width `--ds-bg-hover`; phase text replaced by a 24×24 button, radius `--radius-3xs`, `IconExternal` 16 muted |
| Divider before tasks | 1px `--ds-border-subtle`, margin-top 8, full width |
| Search | height 28; margin 2 16 4; padding 0 10; radius `--radius-xs`; 1px `--ds-border-default`; `IconSearch` 14 muted; placeholder `--text-sm` muted |
| Group heading | padding 10 16 2; `--text-sm` `--ds-text-muted`; gap 6; chevron 12 muted (29 tall) |
| Task row | min-height 32; padding 2 16; gap 10; title `--text-md` primary; blocked suffix muted; owner = avatar 14 + `--text-xs` secondary, gap 4 |
| Bottom spacer | 12 |

### 3.4 Confirm-the-team view

| Element | Metrics |
|---|---|
| Strip | as the attention strip, accent tint; `IconUsers` 16 primary |
| Reason block | margin 12 16 0; padding 10×12; radius `--radius-sm`; `--ds-tile`; quote `--text-sm`, line-height 1.6, wrapped in “ ”; caption `--text-xs` muted, margin-top 4 |
| Expert row | min-height 48; padding 4 16; gap 10; avatar 20; name `--text-md`; tag `--text-xs` muted, margin-left 4; duty `--text-sm` muted |
| Route chip | padding 3×8; radius `--radius-xs`; `--ds-bg-chip`; `--text-sm` secondary; gap 4; `max-width: 46%`; model part truncates first; `IconChevronDown` 12 muted |
| Footer | sticky bottom; padding 10 16; top 1px `--ds-border-subtle`; margin-top 8; background `--ds-bg-primary` |

### 3.5 Activity rail (264 wide frame; rows reuse `session-activity-rail.css`)

| Element | Metrics |
|---|---|
| Heading | 32 tall; title `--text-md` primary regular; count `--text-xs` muted, gap 6; action `--text-sm` muted + `IconChevronRight` 14, gap 2, right-aligned |
| Bar / legend | bar margin-top 4; legend margin-top 6 (same styles as §3.3) |
| Avatar line | margin-top 10; avatars 16 with dots, gap 4; text `--text-sm` secondary, margin-left 6, truncates |
| Task rows | existing rail row: min-height 34, gap 10, glyph 16, label `--text-md` primary, status `--text-xs` muted; a failed status is `--text-md` `--ds-error-ink` (existing rail rule) |
| View all | min-height 30; `--text-sm` muted; chevron 14 |
| Review row | margin-top 6; padding 8×10; radius `--radius-sm`; accent tint; `IconUsers` 16; `--text-sm` |

### 3.6 Chat and member tab

| Element | Metrics |
|---|---|
| Attention card | margin-top 12; padding 10×12; gap 10; radius `--radius-md`; 1px `--ds-border-default`; tone tint; icon 18 (review primary, paused `--ds-warning-ink`); title `--text-md` 500; sub `--text-sm` secondary, at most 2 lines; primary small button |
| Dispatch glyph | shared glyph, 6 before the status word |
| Member tab meta | `--text-xs` `--ds-text-muted`; `flex: 0 1 auto`; truncates before identity and status; tooltip = provider name |

---

## 4. Fidelity checklist

One row per element. **Copy** is zh-CN (§6 has en and keys). **Never** lists what must not appear. Spec IDs match `data-spec` in the canvas.

### 4.1 Workbench header — `panel-360.*`, `panel-414.*`

| ID | Element | Copy | Order and position | Shown when | Never |
|---|---|---|---|---|---|
| W-HDR | header row (§3.3) | — | top, full width | every state | a second header row, badges, a refresh icon button, 恢复团队 in the header |
| W-HDR-ICON | `IconUsers` 16 | — | first, x=16 | always | — |
| W-HDR-TITLE | title | 专家团 | after icon | always | count, project name |
| W-HDR-STATUS | dot + one-line text | §5.1 | after title, takes the free space, truncates first | always | pill/badge style, extra icons |
| W-HDR-PANO | text button `IconWorkflow` 14 + label | 全景 | before More | always | old label 在专家团全景图查看, arrow icon |
| W-HDR-MORE | icon button + menu with one item | 刷新 | last, right edge 16 from the side | always | other menu items |

### 4.2 Attention strip — `panel-360.run|pause|edge`, `panel-360-expanded.edge`

| ID | Element | Copy | Order and position | Shown when | Never |
|---|---|---|---|---|---|
| W-ATT | one block, tone of its first item (§3.1) | — | below header | ≥1 item | separate banners, a dismiss ×, >3 items while collapsed |
| W-ATT-ITEM paused | `IconCirclePause` warning-ink; title + sub; primary button | 团队已暂停 / 已到 `{{hours}}` 小时运行上限［ · 延长或关闭上限后才能恢复］ / 恢复团队 | 1st | `snapshot.paused` | settings link, the hours line |
| W-ATT-ITEM stopping | `IconCircleAlert` warning-ink; one line + tooltip | `team.runLimitStopping` | 1st | hard limit reached, still finishing, not paused yet | action |
| W-ATT-ITEM stale | `IconCircleAlert` warning-ink; one line + tooltip; text action | 当前显示上次加载的数据，可能已过时。 / 重试 | after paused | snapshot stale or the last refresh failed | — |
| W-ATT-ITEM failed | `IconCircleX` error-ink; 失败 in error-ink + task ref; text action | 失败 #6 修复 flaky 测试 / 查看 | after stale, by task number | each failed task | owner, error text |
| W-ATT-ITEM memberFailed | `IconCircleX` error-ink; 失败 + role name; text action | 失败 调研员 米娅 / 查看 | after failed tasks, roster order | each failed member | model id |
| W-ATT-ITEM overlap | `IconTriangleAlert` warning-ink; refs + text; tooltip = `team.overlapTask` (with scope); text action | #4 #5 写入范围重叠 / 查看 | after member failures | each overlap pair with an unfinished task | the scope path inline |
| W-ATT-ITEM soft | `IconTriangleAlert` warning-ink; one line + tooltip | 已到收尾上限，请收集专家结果并结束当前任务。 | last | soft limit reached, hard not reached | action |
| W-ATT-MORE | text toggle + chevron 12 (right collapsed, down expanded) | 还有 `{{count}}` 条 / 收起 | last line of the strip | >3 items | count badge |

### 4.3 Progress — `panel-360.*` except review

| ID | Element | Copy | Order and position | Shown when | Never |
|---|---|---|---|---|---|
| W-PROG-BAR / W-PROG-SEG | bar, segments flex by count, §3.2 order | — | 14 below strip or header | tasks > 0 | percentages, text in the bar, a cancelled segment |
| W-PROG-LEGEND | swatch + "N label" per segment | N 完成 · N 进行中 · N 已暂停 · N 失败 · N 等待 | 8 below the bar, same order as the bar | count > 0 per item | zero counts, percentages |
| W-PROG-LIMIT | one muted line | 当前运行 1.2 小时 · 收尾 3 小时 · 暂停 4 小时 | 6 below the legend | `snapshot.runLimits` present | a warning box |

### 4.4 Members — `panel-360.*`, `panel-360-hover.run`

| ID | Element | Copy | Order and position | Shown when | Never |
|---|---|---|---|---|---|
| W-MEM-HEAD | heading, count = members + 1 | 成员 · 5 (count on the right) | after progress | always | 团队花名册 |
| W-MEM-LEAD | lead row: tile + dot, name, detail, phase | 负责人 / §5.7 | first row | always | click or hover affordance, "Lead Agent" |
| W-MEM-ROW | member row: avatar + dot, 角色 名字, detail, phase | §5.5, §5.6 | after the lead, §5.4 order | each member | model id, provider, 新建/分叉 badge, 打开会话 button, description (except while provisioning) |
| W-MEM-OPEN | replaces the phase text on hover or focus-within | tooltip and aria-label 在主窗口打开 | right edge | hover/focus only | a permanent button |
| empty roster | muted 12px line under the lead row | `team.emptyRoster` | — | no members | — |

### 4.5 Tasks — `panel-360.*`, `panel-360.edge`

| ID | Element | Copy | Order and position | Shown when | Never |
|---|---|---|---|---|---|
| divider | hairline | — | between members and tasks | always | — |
| W-TASK-HEAD | heading, count = all non-deleted tasks | 任务 · 7 | after divider | always | 看板 link, filter chips |
| W-TASK-SEARCH | input | placeholder 搜索任务 | 2 below heading | active tasks (not completed/cancelled) > 8 | status segmented control; search at ≤8 |
| W-TASK-GROUP | label + count; chevron only on collapsible groups | 需要关注 / 进行中 (已暂停 when paused) / 等待 / 已完成 / 已取消 | that order | group not empty | chevrons on always-open groups, empty groups |
| W-TASK-ROW | glyph, "#n subject", blocked suffix, owner | `#4 实现 LSM 压缩 等 #2` · 小林; no owner → 未分配 | §5.9 order | group open | status words in rows, the 任务 N： prefix, badges |
| no tasks | muted 12px line | `team.noTasks` | under heading | no tasks | — |

### 4.6 Confirm the team — `panel-360.review`, `panel-414.review`, `panel-360-scale125.review`

| ID | Element | Copy | Order and position | Shown when | Never |
|---|---|---|---|---|---|
| header | W-HDR | status 等待你确认阵容 | top | review pending | — |
| R-STRIP | accent strip, title + sub | 负责人提议 4 位专家组队 / 确认后才会创建成员并开始派发 | below header | review pending | buttons inside |
| R-REASON | quote block + caption | “`{{reason}}`” / 负责人的理由 | 12 below strip | reason present | 策略理由： label |
| R-HEAD | heading | 提议专家 · 4 | after reason | — | — |
| R-ROW | avatar, 角色 名字 + tag, duty, chip | tag 新成员 or 复用成员 | proposal order | each expert | inline selects; 提供商/模型/思考深度 labels in the row; context badge in the row |
| R-CHIP | button (popover trigger) | `Claude Sonnet 4.5 · 中` | right side of the row | each expert | provider name |
| popover (undrawn, FD13) | the existing three selects stacked, 260 wide, anchored below the chip; first line 上下文：新建/分叉; route errors inside | existing strings | — | chip activated | — |
| R-FOOT | sticky footer: text action left, primary right | 取消提议 / 确认并启动 4 位专家 | bottom | review pending | a second primary button |
| errors (undrawn, FD18) | error-ink 12px lines under R-STRIP | `team.review.conflict`, `team.review.coordinationError` | under the strip | on error | toasts |

### 4.7 Activity rail — `rail.*`

| ID | Element | Copy | Order and position | Shown when | Never |
|---|---|---|---|---|---|
| A-HEAD / A-TITLE / A-COUNT / A-ACTION | heading | 专家团 · 1/7 · 打开 › (review: 专家团 · 审阅 ›, no count) | top | team session | 团队任务, 看板 |
| A-BAR / A-LEGEND | as §4.3 | same legend copy | under heading | tasks > 0, not review | run-limit line |
| A-AVATARS / A-LINE | avatars in member order (no lead) + one line | §5.12 | 10 below legend | not review | lead avatar |
| A-ROW | rail row: glyph, "#n subject", status | §5.11 | ≤3 rows | not review | >3 rows, 任务 N： prefix |
| A-ALL | text row | 查看全部 7 项 › | last | tasks > 0 | — |
| A-REVIEW | accent block | 等待你确认阵容 · 4 位专家 | under heading | review pending | bar, avatars, rows |
| removed | — | — | — | never | the 团队成员 group, the 团队任务 label |

### 4.8 Chat — `chat.*`

| ID | Element | Copy | Order and position | Shown when | Never |
|---|---|---|---|---|---|
| C-CARD review | card | 负责人提议 4 位专家组队 / 确认后才会创建成员并开始派发 / 审阅阵容 | the runtime status lane slot, full transcript width | review pending | the old ghost line 等待团队确认 › |
| C-CARD paused | card, warning | 团队已暂停 / same sub as the strip / 恢复团队 | same slot | paused and no review | — |
| C-DISPATCH-GLYPH | shared glyph | status word unchanged; 已暂停 when paused | row 1, before the status word | each dispatch card | any other change to the card |

### 4.9 Member tab header — `member-tab.*`

| ID | Element | Copy | Order and position | Shown when | Never |
|---|---|---|---|---|---|
| M-META | one muted line, tooltip = provider | `Claude Sonnet 4.5 · 分叉` | row 1, between identity and status | member has a model | provider inline, badge |
| M-GLYPH | shared glyph | phase label as today | row 1, in the status | always | `IconLoader` |
| rest | identity, connector, title, open-in-main | unchanged | unchanged | — | — |

Task tab header: swap to the shared glyph; nothing else changes.

---

## 5. Derivation rules

The canvas implements these rules on the fixture. `canvas/reference.html`, functions `attention`, `memberOrder`, `memberDetail`, `focusTask`, `counts` and `railNew`, is a runnable reference.

5.1 **Status line.** Review pending → 等待你确认阵容, accent dot. Else paused → 已暂停, warning dot. Else completed → 已完成, success dot; completed means the condition under which today's `TeamStatusBadge` shows 已完成. Else 运行中, accent dot, plus ` · 负责人等 {{count}} 位成员` when `count` = members whose phase is running > 0. At 360px the text truncates (frame `panel-360.edge`).

5.2 **Attention items**, in this order:
1. paused, or stopping when not paused yet
2. stale or refresh failed
3. failed tasks, by task number
4. failed members, by roster order
5. overlaps, in snapshot order, only when one of the two tasks is unfinished
6. soft limit

Rules:
- Collapsed: the first 3 items, then 「还有 `{{count}}` 条」. Expanded: all items, then 收起.
- Expansion is component state and resets on remount.
- The strip tone is the first item's tone: error for failed items, warning for every other kind.

5.3 **Counts.**
- completed.
- in_progress, shown as paused while the team is paused.
- failed.
- waiting = blocked + pending.
- cancelled is outside the bar and the legend, but inside both totals (section count, rail `c/t`).
- With 0 tasks, the bar and legend are hidden.

5.4 **Member order and visual phase.** The visual phase is `paused` when `snapshot.paused` and the phase is running. Otherwise it is the phase. Order: running/paused → failed → idle → provisioning → completed. Ties keep roster (creation) order. The lead is always first.

5.5 **Member detail line.** Let `f = memberFocusTask(member, tasks)` (`lib/team-presentation.ts`), and apply the first rule that matches:
- provisioning → `member.description`
- no `f` → 等待派发
- idle and `f` blocked → 等 `{{refs}}` 完成 (refs = `#n` of `f.blockedBy`, by number, space-separated)
- idle and `f` completed → #`{{number}}` 已完成，等新任务
- anything else → `#{{number}} {{subject}}`

5.6 **Member phase text.**
- Text: `team.phase.<phase>`, or `team.pausedBadge` when paused.
- Running adds ` · {{clock}}` (FD2, OD5).
- Colors: running primary, paused `--ds-warning-ink`, failed `--ds-error-ink`, the rest `--ds-text-secondary`.

5.7 **Lead row.**

| | paused | completed | running members n > 0 | otherwise |
|---|---|---|---|---|
| Detail | 已暂停 | 已汇总结果 | 协调中 · 等 `{{n}}` 位成员 | 协调中 |
| Phase | 已暂停 (warning-ink) | 已完成 | 等待中 | 等待中 |
| Dot | warning | success | accent | accent |

5.8 **Task number.** `#n` uses the same number as today's 任务 N (`team.numberedTask`), the 1-based creation order of non-deleted tasks.

5.9 **Task groups.**
- Groups: attention = failed; active = in_progress (label 已暂停 while paused); waiting = blocked first, then pending; completed; cancelled.
- Rows within a group: ascending number.
- Attention, active and waiting are always open and have no chevron.
- Completed starts open only when attention, active and waiting are all empty; otherwise it starts closed.
- Cancelled always starts closed.
- Toggles are component state.

5.10 **Search.** Shown when active tasks > 8. It matches a case-insensitive substring of the subject or `#n`, across all groups:
- Groups with no match are hidden.
- While the query is non-empty, matches in closed groups are shown.
- Clearing the query restores the previous open/closed state.

5.11 **Rail rows.**
- Sort: failed → in_progress → blocked → pending → completed → cancelled, then by number. Show the first 3.
- Status text, first match wins:
  - failed → 失败 (`--text-md`, error-ink)
  - has an owner → the owner's name, plus ` · {{clock}}` when the task is in progress and the owner is running
  - no owner → 未分配

5.12 **Rail line.**

| Case | Line |
|---|---|
| paused | 已暂停，恢复后继续 |
| completed | `{{count}}` 位专家已完成 |
| 1–2 running members | names joined with the locale separator, + 正在工作 |
| more than 2 running | the first 2 names + 等 `{{count}}` 位正在工作 |
| no running members | 等待负责人派发 |

5.13 **Chat lane.** Review pending → review card. Else paused → paused card. Else nothing. At most one card is shown. 审阅阵容 opens the team tab, which shows the confirm view. 恢复团队 runs the same resume action as the strip (OD8).

5.14 **Clock.** `formatElapsedClock((now − member.updatedAt) / 1000)` from `features/chat/activity/subagent-row-presentation.ts` gives values like `12:04`. It ticks through `useSubagentClock`. The accessible name uses the spoken duration form. Shown only for visual phase running. If `member.updatedAt` changes while a member stays running, show no clock and report it (OD5).

---

## 6. Copy

Author **en** and **zh-CN** only. If the locale parity gate still requires the other seven locales, fill them with the English strings mechanically; do not translate. Key names may be adjusted to the file's conventions, but the text, the placement (spec IDs) and the repeat rule may not change. "Once" means the string appears at most once per surface.

### 6.1 Existing keys reused (verified on 82dea8dd3)

| Key | zh-CN | en | Where |
|---|---|---|---|
| `team.title` | 专家团 | Expert Team | W-HDR-TITLE, A-TITLE |
| `team.refresh` | 刷新 | Refresh | W-HDR-MORE menu item |
| `team.resumeButton` | 恢复团队 | Resume Team | paused item, paused card (once per surface) |
| `team.retry` | 重试 | Retry | stale item |
| `team.staleData` | 当前显示上次加载的数据，可能已过时。 | Showing the last loaded data; it may be out of date. | stale item |
| `team.unassigned` | 未分配 | Unassigned | task owner, rail status |
| `team.phase.*` | 准备中 / 空闲 / 进行中 / 失败 / 已完成 | Provisioning / Idle / Running / Failed / Completed | member phase, header 已完成 |
| `team.pausedBadge` | 已暂停 | Paused | header, lead and member phase |
| `team.taskStatus.*` | 等待中 / 进行中 / 受阻 / 已完成 / 失败 / 已取消 | Pending / In progress / Blocked / Completed / Failed / Cancelled | glyph names, dispatch status, 失败 word |
| `team.roles.*` | 规划师 / 执行者 / 调研员 / 审阅者 / 成员 / 专家 | Planner / Executor / Researcher / Reviewer / Member / Expert | names |
| `team.openInMain` | 在主窗口打开 | Open in main window | W-MEM-OPEN, member tab |
| `team.overlapTask` | 任务 `{{tasks}}` 在作用域 `{{scope}}` 上存在冲突 | Tasks `{{tasks}}` overlap on scope: `{{scope}}` | overlap tooltip |
| `team.runLimitHours` | 当前运行 `{{elapsed}}` 小时 · 收尾 `{{soft}}` 小时 · 暂停 `{{hard}}` 小时 | Current run: `{{elapsed}}` h · wrap-up `{{soft}}` h · pause `{{hard}}` h | W-PROG-LIMIT |
| `team.runLimitDisabled` | 已关闭墙钟上限，当前运行时钟仍保留。 | Wall-clock limits are disabled. The run clock is retained. | W-PROG-LIMIT when disabled |
| `team.runLimitSoft` | 已到收尾上限，请收集专家结果并结束当前任务。 | The wrap-up limit was reached. Collect expert results and conclude the current task. | soft item |
| `team.runLimitStopping` | 已到硬上限：正在等待当前工具批次安全结束，后台进程仍保留运行。 | Hard run limit reached: safely finishing the current tool batch. Background processes remain running. | stopping item |
| `team.emptyRoster`, `team.noTasks`, `team.noCurrentTask` | (unchanged) | (unchanged) | empty states |
| `team.context.fresh` / `.fork` | 新建 / 分叉 | Fresh / Fork | M-META, popover context line |
| `team.review.proposedExperts` | 提议专家 | Proposed Experts | R-HEAD |
| `team.review.cancel` | 取消提议 | Cancel Proposal | R-CANCEL |
| `team.review.newMember` / `reusedMember` | 新成员 / 复用成员 | New member / Reused member | R-TAG |
| `team.review.provider` / `model` / `thinking` / `thinkingLevel.*` | 提供商 / 模型 / 思考深度 / 中… | Provider / Model / Thinking / … | popover, chip thinking label |
| `team.review.saving` / `confirming` / `cancelling` / `conflict` / `invalidRoute` / `coordinationError` / `missingProvider` / `missingModel` / `leadOnlyReason` | (unchanged) | (unchanged) | FD16, FD18 |

### 6.2 Changed

| Key | Before | After zh-CN | After en |
|---|---|---|---|
| `team.lead` | Lead Agent | 负责人 | Lead |

### 6.3 New keys

| Key | zh-CN | en | Where |
|---|---|---|---|
| `team.workbench.panorama` | 全景 | Panorama | W-HDR-PANO |
| `team.workbench.moreActions` | 更多操作 | More actions | W-HDR-MORE label |
| `team.workbench.statusRunning` | 运行中 | Running | W-HDR-STATUS |
| `team.workbench.statusRunningWaiting` | 运行中 · 负责人等 `{{count}}` 位成员 | Running · lead waiting for `{{count}}` members | W-HDR-STATUS |
| `team.workbench.statusReview` | 等待你确认阵容 | Waiting for you to confirm the team | W-HDR-STATUS |
| `team.attention.paused` | 团队已暂停 | Team paused | paused item, paused card |
| `team.attention.pausedAtLimit` | 已到 `{{hours}}` 小时运行上限 | Reached the `{{hours}}` h run limit | paused sub (strip and card) |
| `team.attention.extendToResume` | 延长或关闭上限后才能恢复 | Extend or turn off the limit to resume | appended with ` · ` when resume is not allowed yet |
| `team.attention.overlap` | `{{refs}}` 写入范围重叠 | `{{refs}}` overlap in write scope | overlap item |
| `team.attention.view` | 查看 | View | failed, memberFailed, overlap actions |
| `team.attention.more` | 还有 `{{count}}` 条 | `{{count}}` more | W-ATT-MORE |
| `team.attention.less` | 收起 | Show less | W-ATT-MORE |
| `team.workbench.legendCompleted` | `{{count}}` 完成 | `{{count}}` done | legends |
| `team.workbench.legendInProgress` | `{{count}}` 进行中 | `{{count}}` in progress | legends |
| `team.workbench.legendPaused` | `{{count}}` 已暂停 | `{{count}}` paused | legends |
| `team.workbench.legendFailed` | `{{count}}` 失败 | `{{count}}` failed | legends |
| `team.workbench.legendWaiting` | `{{count}}` 等待 | `{{count}}` waiting | legends |
| `team.workbench.members` | 成员 | Members | W-MEM-HEAD |
| `team.workbench.tasks` | 任务 | Tasks | W-TASK-HEAD |
| `team.workbench.leadCoordinating` | 协调中 | Coordinating | lead detail |
| `team.workbench.leadWaitingFor` | 协调中 · 等 `{{count}}` 位成员 | Coordinating · waiting for `{{count}}` members | lead detail |
| `team.workbench.leadSummarized` | 已汇总结果 | Results summarized | lead detail |
| `team.workbench.leadWaiting` | 等待中 | Waiting | lead phase |
| `team.workbench.awaitingDispatch` | 等待派发 | Waiting for a task | member detail |
| `team.workbench.waitingFor` | 等 `{{refs}}` 完成 | Waiting for `{{refs}}` | member detail |
| `team.workbench.doneAwaiting` | #`{{number}}` 已完成，等新任务 | #`{{number}}` done, waiting for the next task | member detail |
| `team.workbench.taskRef` | #`{{number}}` `{{subject}}` | #`{{number}}` `{{subject}}` | rows, details, items |
| `team.workbench.blockedBy` | 等 `{{refs}}` | waits for `{{refs}}` | task row suffix |
| `team.workbench.groupAttention` | 需要关注 | Needs attention | group |
| `team.workbench.groupActive` | 进行中 | In progress | group |
| `team.workbench.groupPaused` | 已暂停 | Paused | group while paused |
| `team.workbench.groupWaiting` | 等待 | Waiting | group |
| `team.workbench.groupCompleted` | 已完成 | Done | group |
| `team.workbench.groupCancelled` | 已取消 | Cancelled | group |
| `team.workbench.searchTasks` | 搜索任务 | Search tasks | W-TASK-SEARCH |
| `team.review.proposal` | 负责人提议 `{{count}}` 位专家组队 | The lead proposed a team of `{{count}}` experts | R-STRIP, review card (once per surface) |
| `team.review.proposalNote` | 确认后才会创建成员并开始派发 | Members are created and tasks dispatched only after you confirm. | R-STRIP, review card (once per surface) |
| `team.review.reasonCaption` | 负责人的理由 | Lead's reasoning | R-REASON |
| `team.review.confirmCount` | 确认并启动 `{{count}}` 位专家 | Confirm & Launch `{{count}}` Experts | R-CONFIRM |
| `team.review.routeChip` | `{{model}}` · `{{thinking}}` | `{{model}}` · `{{thinking}}` | R-CHIP |
| `team.review.contextLine` | 上下文：`{{context}}` | Context: `{{context}}` | popover |
| `team.review.openTeam` | 审阅阵容 | Review Team | review card button |
| `team.memberTab.meta` | `{{model}}` · `{{context}}` | `{{model}}` · `{{context}}` | M-META |
| `panel.activity.teamOpen` | 打开 | Open | A-ACTION |
| `panel.activity.teamReview` | 审阅 | Review | A-ACTION (review) |
| `panel.activity.teamViewAll` | 查看全部 `{{count}}` 项 | View all `{{count}}` | A-ALL |
| `panel.activity.teamReviewPending` | 等待你确认阵容 · `{{count}}` 位专家 | Waiting for you to confirm · `{{count}}` experts | A-REVIEW |
| `panel.activity.teamWorking` | `{{names}}` 正在工作 | `{{names}}` working | A-LINE |
| `panel.activity.teamWorkingMore` | `{{names}}` 等 `{{count}}` 位正在工作 | `{{names}}` and `{{more}}` more working | A-LINE |
| `panel.activity.teamNameSeparator` | 、 | ", " | A-LINE |
| `panel.activity.teamPaused` | 已暂停，恢复后继续 | Paused · continues after resume | A-LINE |
| `panel.activity.teamDone` | `{{count}}` 位专家已完成 | `{{count}}` experts done | A-LINE |
| `panel.activity.teamIdle` | 等待负责人派发 | Waiting for the lead to dispatch | A-LINE |

### 6.4 Keys that may become unused

Delete each key from every locale in the same commit, but only after a repo-wide search shows no remaining use: `team.roster`, `team.taskProgress`, `team.viewInPanorama`, `team.viewAllTasks`, `team.numberedTask`, `team.board`, `team.taskBoard`, `team.back`, `team.assignedTasks`, `team.noAssignedTasks`, `team.openSession`, `team.scopeOverlapCount`, `team.warnings`, `team.openOverlapTask`, `team.viewPanorama`, `team.activeBadge`, `team.runLimitPaused`, `team.runLimitReadyToResume`, `team.review.sectionTitle`, `team.review.reason`, `team.review.confirm`, `team.review.status.pending`, `panel.activity.teamTasks`, `panel.activity.teamTasksLabel`, `panel.activity.teamTasksBoard`, `panel.activity.teamMembers`. Some keys may still be used elsewhere, for example `team.memberDetail` as the member tab's aria-label. Keep those.

---

## 7. DOM contract and assertions

### 7.1 Test hooks (add exactly these)

| Spec ID | Hook |
|---|---|
| panel root | `data-testid="team-panel"` (kept) + `data-view="workbench"` or `"review"` |
| W-HDR / W-HDR-STATUS / W-HDR-PANO / W-HDR-MORE | `team-workbench-header` / `team-status-line` (+ `data-state` run, review, paused, done) / `team-open-panorama` / `team-more-menu` (its one item `team-refresh`) |
| W-ATT / W-ATT-ITEM / W-ATT-MORE | `team-attention` (+ `data-tone`) / `team-attention-item` (+ `data-kind` paused, stopping, stale, failed, memberFailed, overlap, soft) / `team-attention-more` (+ `aria-expanded`) |
| W-PROG-BAR / W-PROG-SEG / W-PROG-LEGEND / W-PROG-LIMIT | `team-progress-bar` / `team-progress-segment` (+ `data-seg`, `data-count`) / `team-progress-legend` (items + `data-seg`) / `team-run-limit-line` |
| W-MEM-HEAD / W-MEM-LEAD / W-MEM-ROW / W-MEM-OPEN | `team-members-heading` (+ `data-count`) / `team-member-lead` / `team-member-row` (+ `data-member`, `data-phase` = visual phase) / `team-member-open-main` |
| W-TASK-HEAD / W-TASK-SEARCH / W-TASK-GROUP / W-TASK-ROW | `team-tasks-heading` (+ `data-count`) / `team-task-search` / `team-task-group` (+ `data-group` attention, active, waiting, completed, cancelled; `data-open`) / `team-task-row` (+ `data-task`, `data-state` = visual state) |
| confirm view | `team-launch-review` (kept, view root); `team-review-strip`; `team-review-reason`; `team-review-expert` (+ `data-member`); `team-review-route-chip` (button, `aria-haspopup="dialog"`); `team-launch-review-cancel-btn` and `team-launch-review-confirm-btn` (kept) |
| rail | group keeps `data-activity-group="teamTasks"`; `activity-team-open` or `activity-team-review` (action); `activity-team-progress`; `activity-team-avatars`; `activity-team-summary`; `activity-team-task-row` (+ `data-state`); `activity-team-view-all`; `activity-team-review-row` |
| chat | lane root `team-attention-lane`; review card `team-review-waiting-indicator` (kept id) + `data-kind="review"`; paused card `team-paused-card` + `data-kind="paused"`; dispatch glyph `team-dispatch-glyph` (+ `data-state`) |
| shared glyph | every glyph root `data-team-glyph` + `data-state` |
| member tab | `team-member-tab-meta` |
| retired (must not exist) | `team-task-board`, `team-member-detail`, `team-task-detail` |

### 7.2 Structural assertions (derive tests from these only)

Fixtures are the states in `fixtures/canvas-data.json`.

| # | Assertion |
|---|---|
| S-01 | `team-panel` has `data-view="workbench"` in run, pause, done and edge, and `data-view="review"` in review. |
| S-02 | In every state, none of the retired hooks exist. There are no roster cards, no 进展 section and no board toggle. |
| S-03 | Header children, in order: icon, 专家团, status line, 全景, more. Exactly two buttons, and no refresh button outside the menu. The menu has exactly one item. |
| S-04 | Status text per state: run 运行中 · 负责人等 2 位成员; review 等待你确认阵容; pause 已暂停; done 已完成. |
| S-05 | Attention kinds, in order: run [failed, overlap]; pause [paused, failed, overlap]; done and review: no strip; edge [stale, failed, failed] + more 还有 3 条; edge expanded: 6 items + 收起. |
| S-06 | The paused item has exactly one primary button, 恢复团队. failed, memberFailed and overlap items each have exactly one text action 查看. stale has 重试. soft and stopping have none. |
| S-07 | Segments in DOM order. Run: completed 1, in_progress 2, failed 1, waiting 3. Pause: completed 1, paused 2, failed 1, waiting 3. Done: completed 7. Legend items mirror the segments. No zero-count items. |
| S-08 | `team-run-limit-line` reads 当前运行 1.2 小时 · 收尾 3 小时 · 暂停 4 小时 in run, and is absent when `runLimits` is null. |
| S-09 | Members heading `data-count` = members + 1. The first row is the lead. Run order: 小林, 米娅, 阿岚, 周周. Edge order: 小林, 周周, 米娅, 阿岚, 诺瓦. |
| S-10 | Run: 小林 detail #2 实现 WAL 与崩溃恢复, phase 进行中 · 12:04; 阿岚 #1 已完成，等新任务, 空闲; 周周 等 #2 #4 完成. Pause: 小林 and 米娅 have `data-phase="paused"` and phase text 已暂停 with no clock. Edge: 诺瓦 准备中 with detail 补充文档与示例; 米娅 失败. |
| S-11 | No member row contains a model id, a provider name, a 新建/分叉 badge or an 打开会话 button. |
| S-12 | Groups. Run: attention 1, active 2, waiting 3, completed 1 with `data-open=false` and no rows rendered. Pause: the active group label is 已暂停. Done: completed 7, open. Edge: adds cancelled 1, closed. |
| S-13 | Task row #4 reads #4 实现 LSM 压缩 with suffix 等 #2 and owner 小林. #7 owner reads 未分配. |
| S-14 | `team-task-search` is absent in run (6 active) and present in edge (10 active). The team tab has no segmented status control. |
| S-15 | Confirm view: no member or task sections; strip title and note; reason block; heading 提议专家 4; 4 expert rows, each with one tag and one chip (`Claude Sonnet 4.5 · 中` etc.); no `select` until a chip is activated; the footer has exactly 取消提议 and 确认并启动 4 位专家. |
| S-16 | Rail: one team group and no `teamMembers` group. Run: count 1/7, action 打开, progress, 4 avatars in member order, summary 小林、米娅 正在工作, rows [#6, #2, #3], view all 查看全部 7 项. Review: action 审阅, the review row, and no progress, avatars or rows. |
| S-17 | Chat. Review: one card, `data-kind="review"`, button 审阅阵容. Pause: one card, `data-kind="paused"`, button 恢复团队. Run and done: no card. Every dispatch card has a `team-dispatch-glyph` whose `data-state` matches the task. |
| S-18 | Every team status glyph in the workbench, rail, chat and the member/task tab headers is the shared component (`data-team-glyph`). Under `prefers-reduced-motion` the spinner's computed `animation-name` is `none`. |
| S-19 | zh-CN contains no "Lead Agent". Spot-check 5 rows of §6.3 in en. No user-visible literal strings remain in the new components. |
| S-20 | At 360 and 414, and at 360 with font scale 1.25: `team-panel` has `scrollWidth <= clientWidth`, and the 全景 and more buttons lie fully inside the panel. |
| S-21 | The member tab shows `team-member-tab-meta` = Claude Sonnet 4.5 · 分叉, between identity and status. No `IconLoader` remains in team headers. |

### 7.3 Behavior assertions

| # | Assertion |
|---|---|
| B-01 | A member row click opens the member tab and a task row click opens the task tab. Strip 查看 opens: the task (failed), the first task of the pair (overlap, as today), the member tab (memberFailed). 重试 calls refresh. |
| B-02 | 恢复团队 in the strip and in the chat card call the same resume action. While resuming, both show 正在保存… and are disabled. |
| B-03 | Editing a chip submits only that member, as today. A conflict reloads the latest strategy and shows `team.review.conflict` under the strip. Invalid route, missing provider and missing model show inside the popover. |
| B-04 | Confirm and cancel keep today's semantics (Host validates all experts) and labels (`confirming`, `cancelling`). |
| B-05 | Completed and cancelled group headers toggle on click, Enter and Space, with `aria-expanded`. |
| B-06 | W-ATT-MORE toggles between collapsed and expanded. |
| B-07 | Search follows 5.10. |
| B-08 | Rail: 打开 opens the team tab; 查看全部 opens it scrolled to 任务; 审阅 opens the confirm view; a task row opens the task tab. |
| B-09 | A stored activity section order that contains `teamMembers` loads without error and drops that id. |
| B-10 | A legacy `{ kind: "board" }` work-panel tab opens the workbench. |
| B-11 | `useTeamExecutionReview` still auto-opens the team tab when a review appears. |
| B-12 | Regression (write it failing first): when `snapshot.paused`, running members read 已暂停 in the rail and the workbench. |

---

## 8. Do and don't

**Do**
- Reuse `Button`, `TooltipButton`, the existing menu, `Input`, `PixelAvatar`, `MemberIdentity`, the rail row classes and the Lucide exports in `components/icons.tsx`: `IconUsers`, `IconWorkflow`, `IconMore`, `IconCirclePause`, `IconCircleX`, `IconCircleAlert`, `IconTriangleAlert`, `IconCircleCheck`, `IconCircleDashed`, `IconCircle`, `IconCircleSlash`, `IconChevronRight`, `IconChevronDown`, `IconExternal`, `IconSearch`.
- Keep every behavior in §7.3.
- Capture implementation frames under the exact names in §11.
- Copy this package into the repo as the first commit (HANDOFF §5).

**Don't**
- Add a control, label, badge, tooltip text, divider, color, shadow or animation that no frame and no row shows.
- Drop anything a frame shows.
- Show a string marked "once" twice on one surface.
- Put status words in task rows, show percentages, add pagination, or add a status filter or segmented control.
- Paste canvas colors; invent tokens; restyle `Button`.
- Show selects inline in expert rows.
- Write a structural test that is not in §7.2, or encode a deviation from a frame as an expectation.
- Touch Host, IPC, `packages/shared` types or SQLite.

---

## 9. Decisions

### 9.1 For the user (defaults applied; change before the build if needed)

| # | Question | Default |
|---|---|---|
| OD1 | Merge 团队任务 and 团队成员 into one 专家团 rail group | Yes |
| OD2 | zh-CN for "Lead Agent" | 负责人 (en: Lead) |
| OD3 | How to edit a route in review | Chip + popover holding the existing three selects |
| OD4 | Chat card while paused | Yes |
| OD5 | Member clock | Running members only, from `member.updatedAt`, no Host field. If `updatedAt` moves during a run, drop the clock and report. |
| OD6 | 已完成 group | Closed, except when it is the only group |
| OD7 | Search threshold | More than 8 active tasks |
| OD8 | Chat 恢复团队 | Resumes directly, as the strip button does (the earlier chat plan said "only opens the tab"; a button labelled 恢复团队 must resume) |
| OD9 | 恢复团队 while the limit still blocks resuming | Stays enabled as today; the sub line adds 延长或关闭上限后才能恢复 |
| OD10 | Commit the package into the repo | Yes, as the PR's first commit, at `docs/design/expert-team/2026-12-01/` (about 5.2 MB, 4.8 MB of it `frames/target/`). `frames/annotated/`, `HANDOFF.md` and `impl/` stay out. |

### 9.2 Fidelity decisions made in this package

| # | Decision | Where |
|---|---|---|
| FD1 | The package canvas uses the app's tokens, metrics and Lucide icons. The chat canvas used the chat host's palette: 12px rows, 14px gutters, a blue accent and Tabler icons. Structure, order and copy are unchanged. | all |
| FD2 | Elapsed uses the rail clock format `12:04` (`formatElapsedClock`), not "12 分" | 5.14 |
| FD3 | The always-on run-limit hours line, which the chat canvas had dropped, is restored as W-PROG-LIMIT | 4.3 |
| FD4 | Attention priority, a 3-item cap with 还有 N 条 and 收起, tone of the first item, not dismissible; stale, soft and stopping join the strip | 4.2, 5.2 |
| FD5 | Pause sub line = 已到 N 小时运行上限 (+ extend hint). Stopping and soft reuse the existing long strings on one line with a tooltip. | 4.2 |
| FD6 | The review note and the paused sub line are one string each, shared by the strip and the chat card | 6.3 |
| FD7 | Legend order = bar order (the chat canvas put 等待 before 失败) | 3.2 |
| FD8 | Done: 已完成 opens and lists all tasks (the chat canvas cut at 4 and showed 还有 3 项) | 5.9 |
| FD9 | Member detail is derived from `memberFocusTask` | 5.5 |
| FD10 | Member order by visual phase; the lead first and not interactive | 5.4 |
| FD11 | Rail rows: priority sort, 3 rows, status text rule | 5.11 |
| FD12 | Rail line rules and name separator | 5.12 |
| FD13 | Chip = composer's model display name + thinking label; the model part truncates first; the popover holds the three existing selects plus a read-only context line (新建/分叉 left the row) | 4.6 |
| FD14 | Existing strings replace illustrative canvas copy: 提议专家 (not 提议的专家), 复用成员 (not 复用) | 6 |
| FD15 | The overflow menu holds exactly one item, 刷新 | 4.1 |
| FD16 | Lead-only decision: the existing `team-lead-decision` block renders directly under the header with tokens updated; the members and tasks sections show their empty states | 2 |
| FD17 | Loading, snapshot error, no members and no tasks keep today's states and strings in the new layout; the bar and legend hide at 0 tasks | 2 |
| FD18 | Review errors render under the strip; route errors render inside the popover; saving, confirming and cancelling use the existing labels | 4.6 |
| FD19 | Member row hover/focus replaces the phase text with the open-in-main button | 4.4 |
| FD20 | Rows, groups, strip actions and chips are real buttons with keyboard support and the app focus ring | 3.1 |
| FD21 | One spinner geometry everywhere (the rail's) | 3.2 |
| FD22 | Panel rows tint full width on hover; rail rows keep the rail's shell hover | 3.3 |
| FD23 | Search filters across groups, with no status segments | 5.10 |
| FD24 | Member tab: model · context meta in row 1 (provider in the tooltip); the shared glyph replaces `IconLoader` | 4.9 |
| FD25 | Rail group id stays `teamTasks`; stored orders drop unknown ids | 7.3 B-09 |
| FD26 | The chat card sits in the existing status-lane slot, at most one card, review first | 5.13 |
| FD27 | Cancelled tasks are outside the bar and legend but inside totals | 5.3 |
| FD28 | When review and paused would both apply, only the review card shows | 5.13 |

---

## 10. Acceptance (definition of done)

The work is done only when all five hold:

1. **Checklist.** Every §4 row is ticked in the PR body, each citing its frame pair or pairs.
2. **Frames.** Implementation screenshots exist for every frame in §11, captured at the same CSS width, DPR 2, theme, state and fixture, and saved as `impl/<same name>.png` beside `frames/` in either copy of the package (§11). The package `.gitignore` keeps `impl/` out of commits. Attach the key pairs to the PR (HANDOFF §6).
3. **Assertions.** S-01…S-21 and B-01…B-12 are implemented and pass, and the repo gates pass.
4. **Side by side.** `compare/compare.html` has a verdict for every frame. There are zero unexplained differences, and every explained difference cites a stand-in (§0) or a decision (§9).
5. **Sign-off.** The user approves the side-by-side review. Until then, report "awaiting sign-off", never "done".

**Allowed differences (not defects):**
- pixels inside avatars
- sample text that live data replaces
- font anti-aliasing and ±1px rounding
- spinner angle

Everything else is a defect, including colors that differ from the token and spacing off by more than 1px.

---

## 11. Frames and capture

`frames/target/` contains 50 PNGs at DPR 2, full content height:

| Name pattern | Width (CSS px) | States | Themes |
|---|---|---|---|
| `panel-360.<state>` | 360 | run, review, pause, done, edge | dark, light |
| `panel-360-hover.run` | 360 | run (first member row hovered) | dark, light |
| `panel-360-expanded.edge` | 360 | edge, strip expanded | dark, light |
| `panel-414.<state>` | 414 | run, review, pause, done | dark, light |
| `panel-360-scale125.<state>` | 360, `--font-scale: 1.25` | run, review, pause, done | dark |
| `rail.<state>` | 264 | run, review, pause, done, edge | dark, light |
| `chat.<state>` | 640 | run, review, pause, done | dark, light |
| `member-tab.<state>` | 360 | run, pause, done | dark, light |

`frames/annotated/` holds 9 annotated overviews: `cur.<state>.dark` and `new.<state>.dark` for 4 states, plus `new.edge.dark`. The cur ones reconstruct today's UI from code and are not authoritative.

**Capture recipe for the implementation:**
- Add `scripts/e2e-team-fidelity.mjs` with the entry `scripts/e2e/team-fidelity.tsx`. Follow `scripts/e2e-team-run-limits-ui.mjs` and `scripts/e2e-overview-reference.mjs`: an esbuild bundle, the compiled Tailwind CSS and Electron `capturePage()`. Do not follow `scripts/e2e-team-review-ui.mjs`, which strips CSS.
- Render the real components with fixtures built from `fixtures/canvas-data.json`.
- Use the container widths above, DPR 2 (`--force-device-scale-factor=2`), reduced motion (`--force-prefers-reduced-motion`) and a frozen clock. Set `member.updatedAt = now − elapsed` so the clocks read 12:04, 04:31, 31:07 and 02:40. Capture the full content height.
- Hover the first member row for the `-hover` frame. Click 还有 3 条 for `-expanded`.
- Name each file exactly like its target. Write to `.review-evidence/team-fidelity/` by default (gitignored), with `--out <dir>` to write elsewhere, then copy the files to `impl/` (§10).

**Re-render and compare:**
- `node tools/render-targets.mjs --check` verifies that the canvas data equals the fixture and that every frame height matches `inventory/inventory.json`.
- If the implementation is captured on a machine other than the one that rendered the targets, run `node tools/render-targets.mjs` there and compare against `frames/rerender/`. Re-rendering changes rasterization only. A height change is a layout problem: stop and report it.
- `compare/compare.html` shows target and implementation side by side, as a slider, as a difference (black means identical) or blinking. Add `?targets=rerender` to compare against `frames/rerender/`. Each frame gets a verdict and a note, and the page builds the summary for the PR body.
