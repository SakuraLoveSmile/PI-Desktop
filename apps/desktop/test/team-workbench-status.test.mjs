import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { createTeamHarness, textOf, countOf } from "./fixtures/team-harness.mjs";

const harness = await createTeamHarness();
const { TeamWorkbench } = await harness.load("/src/components/workpanel/team/TeamWorkbench.tsx");
const { TeamAttentionStrip } = await harness.load("/src/components/workpanel/team/TeamAttentionStrip.tsx");
const { buildTeamTaskRows } = await harness.load("/src/lib/team-presentation.ts");
const { teamAttentionItems } = await harness.load("/src/lib/team-workbench.ts");
const { CANVAS_NOW } = harness.fixture;

const renderWorkbench = (state, options = {}) => {
  const snapshot = harness.fixture.teamSnapshotFor(state);
  if (options.patch) options.patch(snapshot);
  return harness.render(createElement(TeamWorkbench, {
    snapshot, now: CANVAS_NOW, refreshFailed: Boolean(options.refreshFailed), resuming: false,
    onResume() {}, onRefresh() {}, onOpenPanorama() {}, onOpenTask() {}, onOpenMember() {}, onOpenMemberInMain() {},
  }));
};

const itemsFor = (state, patch) => {
  const snapshot = harness.fixture.teamSnapshotFor(state);
  if (patch) patch(snapshot);
  const rows = buildTeamTaskRows(snapshot.tasks, snapshot.members, snapshot.readiness, snapshot.paused);
  return { snapshot, rows, items: teamAttentionItems(snapshot, rows, { refreshFailed: false }) };
};

const kinds = (html) => [...html.matchAll(/data-kind="([a-zA-Z]+)"/g)].map((match) => match[1]);
const segments = (html) => [...html.matchAll(/data-testid="team-progress-segment" data-seg="([a-z_]+)" data-count="(\d+)"/g)]
  .map((match) => [match[1], Number(match[2])]);
const legend = (html) => {
  const block = html.slice(html.indexOf('data-testid="team-progress-legend"'));
  return [...block.matchAll(/<span data-seg="([a-z_]+)"/g)].map((match) => match[1]);
};

test("S-05: the attention strip keeps priority order and caps itself at three items", () => {
  assert.deepEqual(kinds(renderWorkbench("run")), ["failed", "overlap"]);
  assert.deepEqual(kinds(renderWorkbench("pause")), ["paused", "failed", "overlap"]);
  assert.equal(renderWorkbench("done").includes('data-testid="team-attention"'), false);
  const edge = renderWorkbench("edge", { refreshFailed: true });
  assert.deepEqual(kinds(edge), ["stale", "failed", "failed"]);
  assert.match(edge, /data-testid="team-attention" data-tone="warning"/);
  assert.match(textOf(edge), /还有 3 条/);
  assert.match(edge, /aria-expanded="false"/);
});

test("S-05: expanding the strip shows every item and offers 收起", () => {
  const { items } = itemsFor("edge");
  const all = teamAttentionItems(harness.fixture.teamSnapshotFor("edge"),
    buildTeamTaskRows(harness.fixture.teamSnapshotFor("edge").tasks, harness.fixture.teamSnapshotFor("edge").members,
      harness.fixture.teamSnapshotFor("edge").readiness, false), { refreshFailed: true });
  const html = harness.render(createElement(TeamAttentionStrip, {
    items: all, expanded: true, onToggleExpanded() {}, resuming: false, onResume() {}, onRetry() {},
    onOpenTask() {}, onOpenMember() {},
  }));
  assert.deepEqual(kinds(html), ["stale", "failed", "failed", "memberFailed", "overlap", "soft"]);
  assert.match(textOf(html), /收起/);
  assert.match(html, /aria-expanded="true"/);
  assert.ok(items.length > 0);
});

test("S-06: each attention item offers exactly the action its kind allows", () => {
  const items = (state, patch = (snapshot) => snapshot) => itemsFor(state, patch).items;
  const strip = (list, resuming = false) => harness.render(createElement(TeamAttentionStrip, {
    items: list, expanded: true, onToggleExpanded() {}, resuming, onResume() {}, onRetry() {},
    onOpenTask() {}, onOpenMember() {},
  }));
  const pause = strip(items("pause"));
  assert.equal(countOf(pause, "btn-primary"), 1);
  assert.match(textOf(pause), /恢复团队/);
  assert.equal(countOf(pause, "正在保存"), 0);
  assert.match(textOf(strip(items("pause"), true)), /正在保存/);
  assert.match(strip(items("pause"), true), /disabled=""/);
  const edge = strip(items("edge", (snapshot) => { snapshot.runLimits.softMessageId = "soft"; }));
  assert.match(textOf(edge), /查看/);
  assert.match(textOf(edge), /已到收尾上限/);
  const stopping = strip(items("run", (snapshot) => { snapshot.runLimits.hardReachedAt = CANVAS_NOW; })
    .filter((item) => item.kind === "stopping"));
  assert.match(textOf(stopping), /已到硬上限/);
  assert.equal(countOf(stopping, "team-wb-attention-item"), 1);
  assert.equal(countOf(stopping, "team-wb-text-action"), 0);
  assert.equal(countOf(stopping, "btn-primary"), 0);
  const soft = strip(items("edge", (snapshot) => { snapshot.runLimits.softMessageId = "soft"; })
    .filter((item) => item.kind === "soft"));
  assert.equal(countOf(soft, "team-wb-text-action"), 0);
  assert.equal(countOf(soft, "btn-primary"), 0);
});

test("S-07: segments follow the SPEC order and the legend mirrors them", () => {
  const run = renderWorkbench("run");
  assert.deepEqual(segments(run), [["completed", 1], ["in_progress", 2], ["failed", 1], ["waiting", 3]]);
  const pause = renderWorkbench("pause");
  assert.deepEqual(segments(pause), [["completed", 1], ["paused", 2], ["failed", 1], ["waiting", 3]]);
  assert.deepEqual(segments(renderWorkbench("done")), [["completed", 7]]);
  for (const html of [run, pause, renderWorkbench("done")]) {
    assert.deepEqual(legend(html), segments(html).map(([seg]) => seg));
    assert.equal(html.includes('data-count="0"'), false);
  }
  assert.match(textOf(run), /1 完成/);
  assert.match(textOf(run), /3 等待/);
});

test("S-08: the run-limit line is one muted line, and it is absent without limits", () => {
  const run = renderWorkbench("run");
  assert.match(run, /data-testid="team-run-limit-line"/);
  assert.match(textOf(run), /当前运行 1.2 小时 · 收尾 3 小时 · 暂停 4 小时/);
  const without = renderWorkbench("run", { patch: (snapshot) => { delete snapshot.runLimits; } });
  assert.equal(without.includes('data-testid="team-run-limit-line"'), false);
  assert.equal(without.includes("team-warning-box"), false);
});

test("S-12: tasks group by state in one order, with only the settled groups folded", () => {
  const group = (html, id) => {
    const match = html.match(new RegExp(`data-testid="team-task-group" data-(?:group="${id}" data-open="([a-z]+)"|open="([a-z]+)" data-group="${id}")`));
    return match ? (match[1] ?? match[2]) : undefined;
  };
  const run = renderWorkbench("run");
  assert.match(run, /data-testid="team-task-group" data-group="attention" data-open="true"/);
  assert.match(run, /data-testid="team-task-group" data-group="active" data-open="true"/);
  assert.match(run, /data-testid="team-task-group" data-group="waiting" data-open="true"/);
  assert.match(run, /data-testid="team-task-group" data-group="completed" data-open="false"/);
  assert.equal(run.includes('data-task="task-1"'), false);
  assert.equal(countOf(run, 'data-testid="team-task-row"'), 6);
  assert.equal(group(run, "completed"), "false");
  assert.match(textOf(renderWorkbench("pause")), /已暂停 2/);
  const done = renderWorkbench("done");
  assert.match(done, /data-group="completed" data-open="true"/);
  assert.equal(countOf(done, 'data-testid="team-task-row"'), 7);
  const edge = renderWorkbench("edge");
  assert.match(edge, /data-group="cancelled" data-open="false"/);
  assert.equal(edge.includes('data-task="task-11"'), false);
});

test.after(async () => { await harness.close(); });