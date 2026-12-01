# PI-UI-1131 — 上下文洞察改版（会话面板 / 对话框 + 全局总览）

- **Tier**: T1（仅渲染层、测试、E2E 脚本与文档）
- **Branch**: `feat/20261128-pi-ui-1131-context-insights-redesign`
- **Worktree**: `/Users/sakurasep/Documents/Code/Project/Project Worktree/fork-pi-desktop/20261128-feat-pi-ui-1131-context-insights-redesign`
- **Base**: `origin/main` = `a7ed5386ef92f183a93c7663d4f074617383dc73`（收尾时从 `9bec43744` rebase 到最新 main，C1–C3 经 `git range-diff` 核对补丁一致）
- **Status**: C1–C3 改写为 `c62e7cec6` / `931d33598` / `d9a375c23`；C4 `9ff912c98` 修复总览轴标签截断；C5 为本记录；全部门禁与 E2E 通过；PR #121 已合并为 `85413512d`，随 0.15.30 发布（release run `46556154613`）

## 目标

- 会话面板与对话框先展示上下文占用、构成、请求趋势和本次请求；请求选择统一到一个请求栏。
- 工作面板使用构成 / 内容 / 活动三个常驻挂载标签；对话框按构成与内容、活动分区并排展示。
- 合并智能体关系，删除视图默认值面板，将数据口径说明收进按需展开的说明。
- Token 全界面统一为 K/M；未知用量保持未知，不将估算冒充实报。
- 全局总览 KPI 与单一用量图只读用量历史；会话改为可排序表格，保留费用列但不再画费用图。

## 决定

- **D655**：按画板评审改版会话洞察与总览；编号已确认在 `origin/main` 未占用。
- OD1 默认三个标签；OD2 默认紧凑表格；OD3 默认头部停靠图标；OD4 默认删除 Token 样本排序。
- `placement` 存储格式与现有偏好字段不变；趋势开关继续持久化。
- 附件将任务记录放在 C4，但仓库流程要求实现前记录计划，因此本文件在 C1 前创建；收尾时轴标签缺陷单列为 C4，记录本身作为 C5 提交。
- 远端基线比附件记录的 `59db935ce` 多一个发布提交；已按新基线 `9bec43744` 重新定位全部符号，收尾时再 rebase 到 `a7ed5386e`（0.15.29 发布 + 侧边栏项目归属修复）。

## 提交

- C1 `refactor(context-insights): extract formatters and view models`：`c62e7cec6`。
- C2 `feat(context-insights): lead the session view with context in use`：`931d33598`。
- C3 `feat(context-insights): redesign the global usage overview`：`d9a375c23`。
- C4 `fix(context-insights): keep the usage axis labels readable`：`9ff912c98`；截图核对时发现 30 天与单日状态下轴标签被裁成“11-”，改为让抽稀后的标签溢出空列显示。
- C5 `docs(tasks): record PI-UI-1131`：`98e6e309a`。
- 远端：分支 `feat/20261128-pi-ui-1131-context-insights-redesign` 已推送并合并进 `main`（PR #121，合并提交 `85413512d`），随后作为 0.15.30 发布。

## 实际跑过的检查与结果

| 检查 | 结果 |
| --- | --- |
| `git fetch origin`、任务号与 D655 占用检查 | 通过；基线为 `9bec43744` |
| `corepack pnpm install --frozen-lockfile` | 通过；使用仓库锁定 pnpm 12.8.1 |
| `pnpm build:js` | 通过（改前基线） |
| `cargo build -p host-core` | 通过（改前基线） |
| `scripts/e2e-context-insights.mjs` | 改前基线 35/35 通过；候选与基线均为 `9bec43744`，`dirtyCandidate=false` |
| C1 `pnpm build:js` | 通过 |
| C1 `pnpm --filter @pi-desktop/desktop typecheck` | 通过 |
| C1 `pnpm --filter @pi-desktop/desktop test` | 通过：4,627 pass、0 fail、4 skipped |
| C1 `pnpm --filter @pi-desktop/i18n test` | 通过：32/32；首轮缺少 `durationMinutes`，补齐 en / zh-CN 后复跑通过 |
| C1 `pnpm lint` | 通过 |
| C1 `node scripts/check-test-quality.mjs` | 通过；未调整 baseline |
| C1 定向模型与现有 UI 测试 | 通过：27/27 |
| C2 `pnpm build:js` | 通过；最终交互修复后复跑通过 |
| C2 `pnpm --filter @pi-desktop/desktop typecheck` | 通过 |
| C2 `pnpm --filter @pi-desktop/desktop test` | 通过：4,630 pass、0 fail、4 skipped |
| C2 `pnpm --filter @pi-desktop/i18n test` | 通过：32/32 |
| C2 `pnpm lint` | 通过；`style tokens OK` |
| C2 `node scripts/check-test-quality.mjs` | 通过：236 files / 8,023 assertions；未调整 baseline |
| C2 `pnpm docs:check` | 通过：95 对规格、671 文档页 |
| C2 `git diff --check` | 通过 |
| C2 定向模型与 UI 测试 | 通过：30/30 |
| C2 `scripts/e2e-context-insights.mjs` | 最终 35/35 通过 |
| C2 一次性视图切换验证 | 37/37 通过；正式 E2E 的 35 项保持不变 |
| C3 `pnpm build:js` | 通过；最终 `UsageChart` 公式修正后复跑，日志 `c3-build-r3.log` |
| C3 `pnpm --filter @pi-desktop/desktop typecheck` | 通过 |
| C3 `pnpm --filter @pi-desktop/desktop test` | 通过：4,634 pass、0 fail、4 skipped |
| C3 `pnpm --filter @pi-desktop/i18n test` | 通过：32/32 |
| C3 `pnpm lint` | 通过；`style tokens OK` |
| C3 `pnpm docs:check` | 通过：95 对规格、671 文档页 |
| C3 `node scripts/check-test-quality.mjs` | 通过：236 files / 8,023 assertions；未调整 baseline |
| C3 定向 Context Insights 测试 | 通过：34/34 |
| C3 `UsageChart` 回归用例 | 修正前按预期失败、修正后通过；日志 `c3-usagechart-before.log` / `c3-usagechart-after.log` |
| C3 请求固定专项 E2E | 通过：5/5；证据 `pin-only-r4/evidence.json` |
| C3 `scripts/e2e-context-insights.mjs` | 最终 42/42 通过；候选为 `2de25f28d` 加未提交 C3 改动 |
| C3 `scripts/generate-scenario-index.mjs` | 通过：138 suites / 169 executable ids；生成后无额外 tracked diff |
| C3 `git diff --check` | 通过 |
| C4 `git fetch origin`、`pnpm check:pr-base` | 通过；`origin/main` `9bec43744` 是 HEAD `91073472a` 的祖先 |
| C4 `pnpm build:js` | 通过 |
| C4 `cargo fmt --all -- --check` | 通过 |
| C4 `pnpm --filter @pi-desktop/desktop typecheck` | 通过 |
| C4 `pnpm --filter @pi-desktop/desktop test` | 通过：4,634 pass、0 fail、4 skipped |
| C4 `pnpm --filter @pi-desktop/i18n test` | 通过：32/32 |
| C4 `pnpm lint` | 通过；150 files，`style tokens OK` |
| C4 `node scripts/check-test-quality.mjs` | 通过：236 files / 8,023 assertions；未调整 baseline |
| C4 `node scripts/check-architecture.mjs` | 通过；12 个新增 TS/TSX 文件均在预算内 |
| C4 `pnpm check:agent-policy` | 通过 |
| C4 `pnpm docs:check` | 通过：95 对规格、671 文档页 |
| C4 `pnpm docs:scenarios`、`pnpm check:e2e-catalog` | 通过：138 suites / 169 executable ids；生成后无额外 tracked diff |
| C4 `pnpm check:runtime-tests` | 通过 |
| C4 脚本与 Pi patch 测试 | 通过：118/118 |
| C4 `git diff --check origin/main...HEAD`、差异与敏感信息扫描 | 通过；32 files、+3,498 / -1,394；无本地绝对路径、私钥或常见 token 模式 |
| C4 `pnpm test`（首次） | **失败**：`packages/shared` 的 `plus-changelog` 源/产物测试共 24 项失败；递归测试在此中止，未执行 `cargo test -p host-core`。该失败属上游 changelog cutoff 漂移，已由 `origin/main` 的 `01f55ef03`（PR #118）修复 |
| C4 复跑 `pnpm install --frozen-lockfile`、`pnpm build:js` | 通过（pnpm 12.8.1，lockfile 无改动） |
| C4 复跑 `pnpm lint`、`node scripts/check-test-quality.mjs`、`check-architecture.mjs`、`pnpm check:agent-policy` | 通过：150 files、236 files / 8,023、12 个新增 TS/TSX 在预算内、15/15 策略锚点 |
| C4 复跑 `pnpm docs:check`、`docs:scenarios`、`check:e2e-catalog`、`check:runtime-tests`、`check:pr-base` | 通过：95 对 / 673 页、138 suites / 169 ids、runtime tsc、`a7ed5386e` 是 HEAD 祖先 |
| C4 脚本与 Pi patch 测试 | 通过：118/118（按 CI 的三组 `node --test` 命令） |
| C4 复跑 `pnpm test`（全量） | 通过：`packages/shared` 1,342、`agent-runtime` 1,947、`desktop` 4,649（4,645 通过、4 skipped）、`host-core` 1,335，其余包全绿 |
| C4 `cargo fmt --all -- --check`、`cargo clippy --workspace --all-targets --all-features` | 通过；clippy 用 CI 原命令（无 `-D warnings`），仅 `host-core` 2 条既有 `too_many_arguments` 警告 |
| C4 `cargo test -p host-core -p update-helper --locked` | 通过：1,335 + 34 |
| C4 最终 E2E（`after-c4`） | 42/42 通过；候选 `d9a375c23`，基 `a7ed5386e`，15 张 PNG 与 `.layout.json` |
| C4 轴标签修复后复跑（`after-c5`） | E2E 42/42 通过；`pnpm build:js`、`pnpm lint`、桌面 4,649 项、i18n 32 项通过 |

C2 E2E 调试记录：前两次均卡在固定请求断言。首次是细趋势柱悬停预览改变提示区高度，正式脚本改为先真实移动指针并等待预览稳定；第二次截图确认点击后仍显示 `Preview`，根因是预览优先级高于固定而点击没有清除预览，已在 `ContextTrend.tsx` 同步清除。修复后正式 E2E 35/35 通过。视图切换的临时验证首轮返回 DOM 对象触发 CDP 序列化限制，第二轮错误地要求后台 Work Panel 卸载；修正探针后 37/37 通过，临时脚本已删除。

C2 正式证据：`/var/folders/3f/d270m3fx56b4ff4x8l0xcn8m0000gn/T/pi-ui-1131-e2e/after-c2-r3/evidence.json`；日志为同目录上级 `after-c2-r3.log`；15 张 PNG 与各自 `.layout.json` 均保留。视图切换证据：`/var/folders/3f/d270m3fx56b4ff4x8l0xcn8m0000gn/T/pi-ui-1131-e2e/c2-surface-check-r3/evidence.json`。

C2 偏差：附件指定 section key `occupancy`，但该既有 key 文案不可改，因此新增 `contextInsights.contextInUse` 承载“Context in use / 上下文占用”。正式 E2E 只迁移指定交互，固定细柱时增加指针悬停稳定等待，没有增加或删除正式检查项。

C3 实现：总览头部提供 7 天 / 30 天 / 全部与可清除单日入口；五项 KPI 只读 Host 用量历史；一张日 / 周堆叠图与近 12 周热力图共享单日选择；会话卡片改为可排序、可搜索、可按项目筛选且分页的表格，保留费用列并标明受限样本排序；费用图与 Token 样本排序已移除。新增 `OverviewHeader`、`OverviewKpis`、`SessionTable`、`UsageChart`、`UsageHeatmap` 五个组件，行数分别为 112 / 33 / 129 / 82 / 48，未跨越 500 行预算。未改 `crates/`、IPC、preload、Electron main、`packages/shared` 契约或 SQLite。

C3 `UsageChart` 收口：附件要求柱高按 `totalTokens / max(totalTokens)` 计算，不能只按输入 + 缓存读取 + 输出三段求和。回归用例构造两柱可见分段总和相同但 `totalTokens` 为 200 / 100 的数据；修正前两柱都被渲染为 `100%`，修正后为 `100%` / `50%`，缓存写入差异不会再被柱高吞掉。

C3 E2E 探针修复：只读诊断确认请求固定失败来自 hover 预览改变构成行数、使细趋势柱纵向移动，而不是产品状态错误。按授权只修改 `scripts/e2e-context-insights.mjs`：真实移动指针触发预览，重新采样目标位置，等待两帧并连续验证矩形稳定、预览状态与 `elementFromPoint()` 命中，再用 CDP 原生按下 / 抬起完成点击；产品代码未为该竞态改动。专项 5/5 与最终完整 42/42 均通过。

C3 最终证据：`/var/folders/3f/d270m3fx56b4ff4x8l0xcn8m0000gn/T/pi-ui-1131-e2e/after-c3-r4/evidence.json`；日志为同目录上级 `after-c3-r4.log`；15 张 PNG 与各自 `.layout.json` 均保留。关键截图为 `overview-wide.png`、`overview-day.png`、`overview-narrow.png`、`work-panel-wide.png`，已逐张核对默认主题下的总览、单日、窄屏与固定请求状态。

## C4 验证与最终交付记录

- 最终候选为 `9ff912c98cf49f17579c53b9dee470357f018979`，基线为 `origin/main` `a7ed5386ef92f183a93c7663d4f074617383dc73`。C1–C3 差异共 32 files、+3,498 / -1,394，rebase 前后逐文件一致。
- 主要实现文件：C1 为 `format.ts`、`overview-model.ts`、`panel-model.ts` 与模型测试；C2 为 `ContextInsightsDashboard.tsx`、`ContextTrend.tsx`、`RequestBar.tsx`、`CompositionView.tsx`、`ActivityView.tsx`、`AgentsSection.tsx` 与 `styles.css`；C3 为 `ContextInsightsPage.tsx`、`OverviewHeader.tsx`、`OverviewKpis.tsx`、`SessionTable.tsx`、`UsageChart.tsx`、`UsageHeatmap.tsx` 与总览样式；E2E 为 `scripts/e2e-context-insights.mjs`。
- 可观察行为变化：会话洞察以占用、构成、请求趋势和本次请求为主；请求选择统一为单一请求栏；工作面板三个标签常驻挂载，对话框按构成 / 内容与活动分区；总览改为 7 / 30 / 全部 / 单日范围、五项 KPI、单一日 / 周堆叠图、12 周热力图和可排序分页会话表；费用不再画图，Token 样本排序已移除。
- 数据与兼容性：未改 `crates/`、IPC、preload、Electron main、`packages/shared` 契约或 SQLite；Host 用量历史仍是 KPI 与图表唯一权威；未知值不补零，估算与实报保持区分；现有 `placement` 存储格式不变。
- 首次全量失败详情：`pnpm test` 在 `packages/shared` 的 `src/plus-changelog.test.ts` 与 `dist/plus-changelog.test.js` 各失败 12 项，合计 24 项。断言期望上游 cutoff 为 `0.15.27`，实际为 `0.15.28`；该包及其测试相对 `origin/main` 无差异。完整输出保存在 `/var/folders/3f/d270m3fx56b4ff4x8l0xcn8m0000gn/T/pi-ui-1131-e2e/c4-pnpm-test.log`。
- 该阻塞已解除：`origin/main` 的 `01f55ef03`（PR #118，`fix(release): align the changelog overlay test with 0.15.28`）重建了 `plus-changelog` 的固定断言，0.15.29 目录也已对齐。本次未修改 `packages/shared` 或任何 Rust 代码，只是把分支对齐到 `a7ed5386e` 后重跑同一门禁，全部通过。
- 复跑过程中另有两处与本改动无关的环境噪声，均已定位：一是首次门禁脚本嵌套调用拿到 pnpm 11.23.0（仓库锁定 12.8.1），导致 `build:js`/`lint`/`docs:check` 误报失败，并把 `pnpm-lock.yaml` 的 `@pnpm/exe` 条目改写（已还原，改用 12.8.1 后 `--frozen-lockfile` 不再改动；结论：`PATH` 前置 corepack 垫片）；二是本机 `NODE_USE_ENV_PROXY`/`http(s)_proxy` 使 `packages/agent-runtime` 的 `node-proxy` 用例期望 `direct` 却拿到 `environment-proxy`，清空代理变量后通过。
- 另有一次 `update-helper` 的 `lock_is_exclusive_until_the_holder_is_dropped` 在与其他 cargo 任务并发时失败 1 项；单独连跑 3 次与完整复跑均 34/34 通过，判为高负载下的偶发，未改任何 Rust 代码。
- 截图核对时发现并修复的缺陷：30 天与单日状态（图表沿用 30 天窗口）下 X 轴标签被自身列宽裁成“11-”。改为让抽稀标签溢出到相邻空列显示，修复前 `after-c4`、修复后 `after-c5` 各 42/42 通过，轴标签恢复为 `11-01` … `11-26`。

改前证据：`/var/folders/3f/d270m3fx56b4ff4x8l0xcn8m0000gn/T/pi-ui-1131-e2e/before/evidence.json`；日志为同目录 `before.log`；15 张 PNG 与各自 `.layout.json` 保存在同目录。

运行环境：macOS 独立工作树；Host 为工作树内新构建的 `target/debug/pi-desktop-host-core`（0.15.29）；Electron 复用工作树 `apps/desktop/node_modules` 的二进制；E2E 使用独立 `E2E_ROOT` 与本地 fixture provider，运行前清空 `DSH_*`、`ELECTRON_RUN_AS_NODE` 与代理环境变量。

C4 证据：`/var/folders/3f/d270m3fx56b4ff4x8l0xcn8m0000gn/T/pi-ui-1131-e2e/after-c4/evidence.json`（候选 `d9a375c23`，42/42）；轴标签修复后 `after-c5/evidence.json`（候选 `d9a375c23` + 未提交的轴标签改动，内容同 `9ff912c98`，42/42）。两次均保留 15 张 PNG 与各自 `.layout.json`，关键截图 `overview-day.png`、`overview-wide.png` 已逐张核对。

## NOT RUN 与原因

- C1 候选 E2E：NOT RUN；C1 未接入组件，渲染与可观察行为不变，改前基线已 35/35 通过。
- C1 新截图：NOT RUN；没有渲染变化，沿用改前基线截图。
- 另一主题截图：NOT RUN；按附件只验收默认主题。
- C3 独立代码审查：NOT RUN；审查委派连接返回 403，未将失败委派计为通过。
- C4 `pnpm test`：首次 FAIL（`packages/shared` 24 项，已由上游 `01f55ef03` 修复），对齐 `a7ed5386e` 后复跑通过。
- 其他主题截图：NOT RUN；按附件只验收默认主题。
- E2E 官方 `test:e2e:family`/`nightly` 全量套件：NOT RUN；本轮只跑本任务的 `scripts/e2e-context-insights.mjs`，云端门禁负责其他套件。
- 云端门禁、推送、PR、合并与发布：NOT RUN；等待用户逐项明确授权。

## 已知风险 / 待办

- 热力图已扩为 84 天；「全部」范围会惰性请求周桶，现有 E2E 已覆盖该路径。
- decisions-log 已有两条 D654（英文侧边栏图标网格与单一会话摘要），本次不改，作为既有漂移报告。
- 单日状态的头部会换行：`Refresh` 被挤到第二行（1280 宽、项目筛选 + 搜索 + 日期控件同时出现时）。这是既有布局行为，本次未改；若要收口需要重新排布总览头部。
- `UsageChart` 在 30 天窗口下每列约 15px，轴标签靠“溢出到空列”保持可读；若以后把抽稀间隔 `labelEvery` 改成 1，需要重新考虑标签密度。
- 合并与发布已完成：`main` 为 `2aef32b48`，`v0.15.30` 已发布；本地任务 worktree 已清理，远端任务分支按规范保留，删除远端分支需单独授权。
