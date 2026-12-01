import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { createTeamHarness, textOf, ordered, countOf } from "./fixtures/team-harness.mjs";

const harness = await createTeamHarness();
const { TeamPanel } = await harness.load("/src/components/workpanel/TeamPanel.tsx");
const { TeamMoreMenuItems } = await harness.load("/src/components/workpanel/team/TeamWorkbenchHeader.tsx");
const { TeamAttentionStrip } = await harness.load("/src/components/workpanel/team/TeamAttentionStrip.tsx");
const { TeamDispatchCard } = await harness.load("/src/features/chat/transcript/TeamDispatchCard.tsx");
const dispatchCard = (await harness.load("/src/features/chat/transcript/TeamDispatchCard.tsx")).TeamDispatchCard;
const fixture = harness.fixture;

/** What a row holds, from its own marker to the next row of the same kind. */
function rowOf(html, start, end) {
  const from = html.indexOf(start);
  if (from < 0) return "";
  const to = html.indexOf(end, from + start.length);
  return html.slice(from, to < 0 ? undefined : to);
}

const renderPanel = (state) => {
  harness.useSnapshot(state);
  return harness.render(createElement(TeamPanel, {
    teamSessionId: "team-canvas", onSelectSession() {}, onOpenMember() {}, onOpenPanorama() {}, onOpenTask() {},
  }));
};

const renderState = (state) => {
  const html = renderPanel(state);
  return { html, text: textOf(html) };
};

test("S-01/S-02: the team tab is the workbench, or the confirm view, and no retired surface survives", () => {
  for (const state of ["run", "pause", "done", "edge"]) {
    const { html } = renderState(state);
    assert.match(html, /data-testid="team-panel" data-view="workbench"/, state);
  }
  assert.match(renderPanel("review"), /data-testid="team-panel" data-view="review"/);
  for (const state of ["run", "review", "pause", "done", "edge"]) {
    const { html, text } = renderState(state);
    for (const retired of ["team-task-board", "team-member-detail", "team-task-detail"]) {
      assert.equal(html.includes(`data-testid="${retired}"`), false, `${state} keeps ${retired}`);
    }
    assert.equal(text.includes("团队花名册"), false, state);
    assert.equal(text.includes("进展"), false, state);
    assert.equal(text.includes("看板"), false, state);
  }
});

test("S-03: the header holds icon, title, status, panorama and the one overflow menu", () => {
  const { html, text } = renderState("run");
  const header = rowOf(html, '<header class="team-wb-header"', 'data-testid="team-attention"');
  assert.match(header, /<header class="team-wb-header"/);
  assert.equal(countOf(header, "<button"), 2);
  assert.ok(ordered(header, "<svg", "team-wb-title", "team-status-line", "team-open-panorama", "team-more-menu"));
  assert.equal(header.includes('data-testid="team-refresh"'), false);
  const menu = harness.render(createElement(TeamMoreMenuItems, { onRefresh() {} }));
  assert.equal(countOf(menu, "<button"), 1);
  assert.match(textOf(menu), /刷新/);
  assert.match(text, /专家团/);
  assert.match(header, /aria-haspopup="menu"/);
});

test("S-04: one status line per state", () => {
  assert.match(textOf(renderPanel("run")), /运行中 · 负责人等 2 位成员/);
  assert.match(textOf(renderPanel("pause")), /已暂停/);
  assert.match(textOf(renderPanel("done")), /已完成/);
  assert.match(renderPanel("run"), /data-testid="team-status-line" data-state="run" data-tone="accent"/);
  assert.match(renderPanel("pause"), /data-state="paused" data-tone="warning"/);
  assert.match(renderPanel("done"), /data-state="done" data-tone="success"/);
});

test("S-09: the members heading counts the lead, and members read in visible-phase order", () => {
  const run = renderState("run");
  assert.match(run.html, /data-testid="team-members-heading" data-count="5"/);
  assert.ok(ordered(run.html, 'data-testid="team-member-lead"', 'data-testid="team-member-row"'));
  assert.equal(countOf(run.html, 'data-testid="team-member-row"'), 4);
  assert.ok(ordered(run.html, 'data-member="member-lin"', 'data-member="member-mia"',
    'data-member="member-alan"', 'data-member="member-zhou"'));
  const edge = renderState("edge");
  assert.match(edge.html, /data-testid="team-members-heading" data-count="6"/);
  assert.ok(ordered(edge.html, 'data-member="member-lin"', 'data-member="member-zhou"',
    'data-member="member-mia"', 'data-member="member-alan"', 'data-member="member-nova"'));
});

test("S-10: the member line says what each member is doing, and pause rewrites the running ones", () => {
  const run = renderState("run");
  const lin = rowOf(run.html, 'data-member="member-lin"', 'data-testid="team-member-row"');
  assert.match(textOf(lin), /执行者 小林/);
  assert.match(textOf(lin), /#2 实现 WAL 与崩溃恢复/);
  assert.match(textOf(lin), /进行中 · 12:04/);
  const alan = rowOf(run.html, 'data-member="member-alan"', 'data-testid="team-member-row"');
  assert.match(textOf(alan), /#1 已完成，等新任务/);
  assert.match(textOf(alan), /空闲/);
  const zhou = rowOf(run.html, 'data-member="member-zhou"', 'data-testid="team-member-row"');
  assert.match(textOf(zhou), /等 #2 #4 完成/);

  const pause = renderState("pause");
  assert.match(pause.html, /data-member="member-lin" data-phase="paused"/);
  assert.match(pause.html, /data-member="member-mia" data-phase="paused"/);
  assert.equal(pause.text.includes("12:04"), false);
  const pausedLin = rowOf(pause.html, 'data-member="member-lin"', 'data-testid="team-member-row"');
  assert.match(textOf(pausedLin), /已暂停/);

  const edge = renderState("edge");
  const nova = rowOf(edge.html, 'data-member="member-nova"', 'data-testid="team-member-row"');
  assert.match(textOf(nova), /准备中/);
  assert.match(textOf(nova), /补充文档与示例/);
  const mia = rowOf(edge.html, 'data-member="member-mia"', 'data-testid="team-member-row"');
  assert.match(textOf(mia), /失败/);
});

test("S-11: a member row carries no model, provider, context badge or open-session button", () => {
  const { html, text } = renderState("run");
  assert.equal(html.includes("claude-sonnet-4-5"), false);
  assert.equal(html.includes("claude-opus-4-1"), false);
  assert.equal(html.includes("Anthropic"), false);
  assert.equal(text.includes("打开会话"), false);
  for (const word of ["新建", "分叉"]) assert.equal(text.includes(word), false, word);
});

test("S-13: a task row reads #n subject, its blocked suffix and its owner", () => {
  const { html } = renderState("run");
  const four = rowOf(html, 'data-task="task-4"', 'data-testid="team-task-row"');
  const fourText = textOf(four);
  assert.match(fourText, /#4 实现 LSM 压缩/);
  assert.match(fourText, /等 #2/);
  assert.match(fourText, /小林/);
  const seven = rowOf(html, 'data-task="task-7"', 'data-testid="team-task-row"');
  assert.match(textOf(seven), /未分配/);
});

test("S-14: the search appears only past eight open tasks, and there is no status control", () => {
  const run = renderState("run");
  assert.equal(run.html.includes('data-testid="team-task-search"'), false);
  const edge = renderState("edge");
  assert.match(edge.html, /data-testid="team-task-search"/);
  assert.match(edge.html, /placeholder="搜索任务"/);
  for (const html of [run.html, edge.html]) {
    assert.equal(html.includes("team-board-filters"), false);
    assert.equal(html.includes("<select"), false);
  }
});

test("S-19: the copy is catalog-backed in both languages and no raw key leaks into the DOM", async () => {
  await harness.i18n.changeLanguage("zh-CN");
  const chinese = renderPanel("run");
  assert.equal(textOf(chinese).includes("Lead Agent"), false);
  assert.equal(chinese.includes(">team."), false);
  await harness.i18n.changeLanguage("en");
  const english = harness.render(createElement(TeamPanel, {
    teamSessionId: "team-canvas", onSelectSession() {}, onOpenMember() {}, onOpenPanorama() {}, onOpenTask() {},
  }));
  assert.match(textOf(english), /Running · lead waiting for 2 members/);
  assert.match(textOf(english), /Members/);
  assert.match(textOf(english), /Tasks/);
  assert.match(textOf(english), /#4 Implement LSM compaction|#4 /);
  harness.i18n.changeLanguage("zh-CN");
  const { en } = harness.fixture.catalogs ?? {};
});

test("S-17: a dispatch card carries the shared glyph and the paused word", () => {
  const TeamDispatchCard = dispatchCard;
  const card = (taskId, status) => harness.render(createElement(TeamDispatchCard, {
    card: { teamSessionId: "team-canvas", taskId, task: { subject: "fixture", status, ownerMemberName: "lin" }, firstCreateMessageId: "m-1" },
  }));
  harness.useSnapshot("pause");
  const paused = card("task-2", "in_progress");
  assert.match(paused, /data-testid="team-dispatch-glyph"/);
  assert.match(paused, /data-state="paused"/);
  assert.match(textOf(paused), /已暂停/);
  harness.useSnapshot("run");
  const running = card("task-2", "in_progress");
  assert.match(running, /data-state="in_progress"/);
  assert.match(textOf(running), /进行中/);
});

test.after(async () => { await harness.close(); });