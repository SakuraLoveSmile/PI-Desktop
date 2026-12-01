/**
 * C5 — the activity rail's one 专家团 group (SPEC §4.7). Every case comes from S-16,
 * B-08, B-09 or the pure rules §5.3, §5.11 and §5.12; nothing here asserts markup the
 * spec does not ask for. zh-CN is the frame language, so the copies are the §6 ones.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import i18n from "i18next";
import { I18nextProvider } from "react-i18next";
import { catalogs } from "@pi-desktop/i18n";
import { createServer } from "vite";

const server = await createServer({
  root: fileURLToPath(new URL("..", import.meta.url)),
  configFile: false,
  server: { middlewareMode: true, hmr: false, ws: false },
  esbuild: { jsx: "automatic" },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
await i18n.init({ lng: "zh-CN", resources: { "zh-CN": { translation: catalogs["zh-CN"] } } });
const { TeamRailGroup } = await server.ssrLoadModule("/src/components/workpanel/team/TeamRailGroup.tsx");
const { revealTeamTasks } = await server.ssrLoadModule("/src/features/chat/activity/ActivityTeamTasksSection.tsx");
const rail = await server.ssrLoadModule("/src/lib/team-rail.ts");
const { mergeActivitySectionOrder } = await server.ssrLoadModule("/src/features/chat/activity/activity-section-order.ts");
const { createActivitySectionOrderStore } = await server.ssrLoadModule("/src/features/chat/activity/use-activity-section-order.ts");
const canvas = await server.ssrLoadModule("/test/fixtures/team-canvas.ts");

const NOOP = () => {};
const snapshot = (state) => canvas.teamSnapshotFor(state);
const count = (html, needle) => html.split(needle).length - 1;
const text = (html) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const render = (props, state = "run") => renderToStaticMarkup(createElement(I18nextProvider, { i18n },
  createElement(TeamRailGroup, {
    snapshot: snapshot(state), now: canvas.CANVAS_NOW,
    onOpen: NOOP, onViewAll: NOOP, onOpenTask: NOOP, ...props,
  })));

/** The task rows as the rail draws them: the visual state §7.1 asks for, then the words §5.11 puts in the row. */
const taskRows = (html) => [...html.matchAll(/data-testid="activity-team-task-row"[\s\S]*?<\/button>/g)].map(([chunk]) => ({
  state: chunk.match(/data-state="([^"]+)"/)?.[1],
  text: chunk.slice(chunk.indexOf(">") + 1).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
}));
/** The avatar line, in drawing order, with the phase each avatar's dot shows. */
const avatarPhases = (html) => [...html.matchAll(/class="session-activity-team-avatar" data-phase="([^"]+)"/g)].map((match) => match[1]);
const summary = (html) => html.match(/data-testid="activity-team-summary">([^<]*)</)?.[1];
const legend = (html) => {
  const chunk = html.match(/class="session-activity-team-legend">([\s\S]*?)<\/div>/)?.[1] ?? "";
  return [...chunk.matchAll(/<span>(?:<i[^>]*><\/i>)?([^<]*)<\/span>/g)].map((match) => match[1]);
};

test("S-16 run: one 专家团 group with the count, the bar, the avatar line, three rows and the way to all of them", () => {
  const html = render({});
  // One group, and the removed 团队成员 group has no hook to render through any more.
  assert.equal(count(html, 'data-activity-group="teamTasks"'), 1);
  assert.doesNotMatch(html, /teamMembers|team-members/);
  assert.doesNotMatch(html, /panel\.activity\.teamMembers/);
  assert.match(html, /class="session-activity-team-title" id="[^"]*">专家团</);
  // Heading: count 1/7 and 打开.
  assert.match(html, /class="session-activity-team-count">1\/7</);
  assert.match(html, /data-testid="activity-team-open"[^>]*>打开</);
  assert.equal(count(html, 'data-testid="activity-team-open"'), 1);
  // The bar, in §3.2 order, then the same legend copy as the panel.
  assert.equal(count(html, 'data-testid="activity-team-progress"'), 1);
  assert.deepEqual(legend(html), ["1 完成", "2 进行中", "1 失败", "3 等待"]);
  // Four avatars in §5.4 order — running, running, idle, idle — and no lead avatar.
  assert.equal(count(html, 'data-testid="activity-team-avatars"'), 1);
  assert.deepEqual(avatarPhases(html), ["running", "running", "idle", "idle"]);
  assert.match(html, /小林、米娅 正在工作/);
  assert.doesNotMatch(html, /负责人/);
  // Rows: failed #6, then the two in progress by number, each with its §5.11 status word.
  assert.deepEqual(taskRows(html), [
    { state: "failed", text: "#6 修复 flaky 测试 失败" },
    { state: "in_progress", text: "#2 实现 WAL 与崩溃恢复 小林 · 12:04" },
    { state: "in_progress", text: "#3 编写基准测试 米娅 · 04:31" },
  ]);
  // And the way to all seven.
  assert.match(html, /data-testid="activity-team-view-all"[^>]*>查看全部 7 项</);
});

test("S-16 review: the review row alone, under 审阅 — no count, no bar, no avatars, no rows", () => {
  const html = render({ review: canvas.reviewFor("review") }, "review");
  assert.equal(count(html, 'data-testid="activity-team-review"'), 1);
  assert.deepEqual(legend(html), []);
  assert.match(html, /data-testid="activity-team-review-row"/);
  assert.match(html, /等待你确认阵容 · 4 位专家/);
  for (const hook of ["activity-team-open", "activity-team-progress", "activity-team-avatars", "activity-team-summary",
    "activity-team-task-row", "activity-team-view-all"]) {
    assert.equal(count(html, `data-testid="${hook}"`), 0, hook);
  }
  assert.doesNotMatch(html, /class="session-activity-team-count"/);
  assert.doesNotMatch(html, /打开/);
});

test("S-16 pause, done and edge: the count, the line and the rows follow the state", () => {
  const pause = render({}, "pause");
  assert.match(pause, /class="session-activity-team-count">1\/7</);
  assert.deepEqual(legend(pause), ["1 完成", "2 已暂停", "1 失败", "3 等待"]);
  assert.equal(summary(pause), "已暂停，恢复后继续");
  assert.deepEqual(taskRows(pause), [
    { state: "failed", text: "#6 修复 flaky 测试 失败" },
    { state: "paused", text: "#2 实现 WAL 与崩溃恢复 小林" },
    { state: "paused", text: "#3 编写基准测试 米娅" },
  ]);

  const done = render({}, "done");
  assert.match(done, /class="session-activity-team-count">7\/7</);
  assert.deepEqual(legend(done), ["7 完成"]);
  assert.equal(summary(done), "4 位专家已完成");
  assert.deepEqual(taskRows(done), [
    { state: "completed", text: "#1 设计存储引擎接口 阿岚" },
    { state: "completed", text: "#2 实现 WAL 与崩溃恢复 小林" },
    { state: "completed", text: "#3 编写基准测试 米娅" },
  ]);

  const edge = render({}, "edge");
  assert.match(edge, /class="session-activity-team-count">1\/12</);
  assert.deepEqual(legend(edge), ["1 完成", "2 进行中", "2 失败", "6 等待"]);
  assert.equal(summary(edge), "小林、周周 正在工作");
  assert.deepEqual(avatarPhases(edge), ["running", "running", "failed", "idle", "provisioning"]);
  assert.equal(count(edge, 'class="session-activity-team-avatar" data-phase'), 5);
  assert.deepEqual(taskRows(edge).map((row) => [row.state, row.text]), [
    ["failed", "#3 编写基准测试 失败"], ["failed", "#6 修复 flaky 测试 失败"], ["in_progress", "#2 实现 WAL 与崩溃恢复 小林 · 31:07"],
  ]);
  assert.match(edge, /查看全部 12 项/);
});

test("§5.12: three or more running members name two and count them all", () => {
  const run = snapshot("run");
  const three = { ...run, members: run.members.map((member) => ({ ...member,
    phase: ["lin", "mia", "alan"].includes(member.name) ? "running" : "idle" })) };
  // Ties keep roster order, so the first two running members are 阿岚 and 小林 here.
  assert.equal(summary(render({ snapshot: three })), "阿岚、小林 等 3 位正在工作");
});

test("§5.11: rows sort failed, in progress, blocked, pending, completed, cancelled, then by number", () => {
  const row = (ordinal, state) => ({
    task: { taskId: `task-${ordinal}`, subject: `Subject ${ordinal}`, status: state === "blocked" ? "pending" : state === "paused" ? "in_progress" : state },
    ordinal, state,
  });
  const every = [row(1, "cancelled"), row(2, "completed"), row(3, "pending"), row(4, "blocked"), row(5, "paused"),
    row(6, "in_progress"), row(7, "failed")];
  assert.deepEqual(rail.teamRailRows(every, 7).map((entry) => entry.state),
    ["failed", "paused", "in_progress", "blocked", "pending", "completed", "cancelled"]);
  // Three at most, and a tie keeps the lower number first.
  assert.deepEqual(rail.teamRailRows(every).map((entry) => entry.ordinal), [7, 5, 6]);
  assert.deepEqual(rail.teamRailRows([row(12, "failed"), row(3, "failed")]).map((entry) => entry.ordinal), [3, 12]);
  assert.deepEqual(rail.teamRailRows([]), []);
});

test("§5.11: the status word is 失败, then the owner — with their clock only while they run — then 未分配", () => {
  const { members } = snapshot("run");
  const owner = (name, sessionId, phase) => ({ sessionId, handle: sessionId, displayName: name, role: "executor", phase, paused: false });
  const row = (state, holder) => ({ task: { taskId: "task-2", subject: "S", status: "in_progress" }, ordinal: 2, state, ...(holder ? { owner: holder } : {}) });
  const now = canvas.CANVAS_NOW;
  const lin = owner("小林", "member-lin", "running");
  const alan = owner("阿岚", "member-alan", "idle");
  assert.deepEqual(rail.teamRailRowStatus(row("failed", lin), { members, now }), { kind: "failed" });
  assert.deepEqual(rail.teamRailRowStatus(row("in_progress", lin), { members, now }), { kind: "owner", name: "小林", clock: "12:04" });
  // The clock belongs to a running owner, never to the task alone.
  assert.deepEqual(rail.teamRailRowStatus(row("in_progress", alan), { members, now }), { kind: "owner", name: "阿岚" });
  for (const state of ["paused", "blocked", "pending", "completed", "cancelled"]) {
    assert.deepEqual(rail.teamRailRowStatus(row(state, lin), { members, now }), { kind: "owner", name: "小林" }, state);
  }
  assert.deepEqual(rail.teamRailRowStatus(row("pending", undefined), { members, now }), { kind: "unassigned" });
});

test("§5.12: one line for paused, completed, nobody running, one or two running and more than two", () => {
  assert.deepEqual(rail.teamRailLine(null), { case: "idle" });
  assert.deepEqual(rail.teamRailLine(snapshot("pause")), { case: "paused" });
  assert.deepEqual(rail.teamRailLine(snapshot("done")), { case: "completed", count: 4 });
  const run = snapshot("run");
  const phases = (phases) => ({ ...run, members: run.members.map((member) => ({ ...member, phase: phases[member.name] ?? "idle" })) });
  assert.deepEqual(rail.teamRailLine(phases({})), { case: "idle" });
  assert.deepEqual(rail.teamRailLine(phases({ lin: "running" })), { case: "working", names: ["小林"], running: 1 });
  assert.deepEqual(rail.teamRailLine(phases({ lin: "running", mia: "running" })), { case: "working", names: ["小林", "米娅"], running: 2 });
  assert.deepEqual(rail.teamRailLine(phases({ lin: "running", mia: "running", alan: "running" })),
    { case: "working", names: ["阿岚", "小林"], running: 3 });
});

test("§5.3: the heading counts completed over every task, cancelled included in the total", () => {
  const rows = snapshot("edge").tasks.map((task, index) => ({
    task, ordinal: index + 1,
    state: task.status === "cancelled" ? "cancelled" : task.status === "pending" ? "pending" : task.status,
  }));
  assert.deepEqual(rail.teamRailCounts(rows), { completed: 1, total: 12 });
  assert.deepEqual(rail.teamRailCounts([]), { completed: 0, total: 0 });
});

test("B-08: 打开 and 审阅 open the Team tab, 查看全部 that tab with the tasks target, a row its own task tab", () => {
  const pick = (tab) => ({ id: tab.id, kind: tab.kind, target: tab.teamTarget, label: tab.label });
  assert.deepEqual(pick(rail.teamRailOpenTab("team-1")), { id: "team:team-1", kind: "team", target: undefined, label: undefined });
  // The same tab id, so the tasks entry never stacks a second Team tab.
  assert.deepEqual(pick(rail.teamRailTasksTab("team-1")), { id: "team:team-1", kind: "team", target: { kind: "board" }, label: undefined });
  assert.deepEqual(pick(rail.teamRailTaskTab("team-1", "task-2", "实现 WAL 与崩溃恢复")),
    { id: "team:team-1:task:task-2", kind: "team", target: { kind: "task", taskId: "task-2" }, label: "实现 WAL 与崩溃恢复" });
  // The tasks scroll is a no-op with no work panel mounted (and with no document at all, as here).
  assert.equal(revealTeamTasks(), undefined);
});

test("B-09: a stored section order that names the removed 团队成员 group loads and drops that id", () => {
  const stored = ["teamMembers", "todos", "teamTasks", "live"];
  const merged = mergeActivitySectionOrder(stored);
  assert.ok(!merged.includes("teamMembers"));
  // Everything else keeps the order it was stored in.
  assert.deepEqual(merged.filter((id) => stored.includes(id)), ["todos", "teamTasks", "live"]);
  // The rail's own loader walks that same path, so a stored order loads without error.
  const store = createActivitySectionOrderStore(() => ({
    getItem: () => JSON.stringify(stored), setItem: NOOP, removeItem: NOOP,
  }));
  assert.deepEqual(store.get(), merged);
  // An order that was nothing but the removed id falls back to the default one.
  assert.deepEqual(mergeActivitySectionOrder(["teamMembers"]), [...mergeActivitySectionOrder(undefined)]);
});

test.after(async () => { await server.close(); });
