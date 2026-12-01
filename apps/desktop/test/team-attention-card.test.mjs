import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { createServer } from "vite";
import { createTeamHarness, textOf, countOf } from "./fixtures/team-harness.mjs";

const harness = await createTeamHarness();
const fixture = harness.fixture;
const { teamAttentionCardFor } = await harness.load("/src/hooks/useTeamAttentionLane.ts");
const { TeamAttentionCard, TeamAttentionLane } = await harness.load("/src/features/chat/transcript/TeamAttentionCard.tsx");
const { useTeamResume } = await harness.load("/src/hooks/useTeamResume.ts");

const RESUME_HOOK = "/src/hooks/useTeamResume.ts";

const renderCard = (view, extra = {}) => harness.render(createElement(TeamAttentionCard, {
  view, resuming: false, onResume() {}, onOpenTeam() {}, ...extra,
}));

const review = fixture.reviewFor("review");
const pausedView = teamAttentionCardFor(fixture.teamSnapshotFor("pause"), null);

test("S-17: a waiting review draws one review card with its proposal copy and 审阅阵容", () => {
  const view = teamAttentionCardFor(fixture.teamSnapshotFor("review"), review);
  assert.deepEqual(view, { kind: "review", teamSessionId: "team-canvas", memberCount: 4 });
  const html = renderCard(view);
  const text = textOf(html);
  assert.match(html, /data-testid="team-review-waiting-indicator"/);
  assert.match(html, /data-kind="review"/);
  assert.match(text, /负责人提议 4 位专家组队/);
  assert.match(text, /确认后才会创建成员并开始派发/);
  assert.match(text, /审阅阵容/);
  assert.doesNotMatch(text, /恢复团队/);
  assert.equal(countOf(html, "<button"), 1);
  assert.match(html, /class="team-attention-card"/);
  assert.match(html, /team-attention-card-icon/);
});

test("S-17: a paused team draws one paused card with the strip sub line and 恢复团队", () => {
  assert.equal(pausedView.kind, "paused");
  assert.equal(pausedView.hours, 4);
  const html = renderCard(pausedView);
  const text = textOf(html);
  assert.match(html, /data-testid="team-paused-card"/);
  assert.match(html, /data-kind="paused"/);
  assert.match(text, /团队已暂停/);
  assert.match(text, /已到 4 小时运行上限 · 延长或关闭上限后才能恢复/);
  assert.match(text, /恢复团队/);
  assert.doesNotMatch(text, /审阅阵容/);
  assert.equal(countOf(html, "<button"), 1);
  assert.doesNotMatch(html, /disabled/);
});

test("OD9: the extend hint appears only while the run limit still blocks resuming", () => {
  const snapshot = fixture.teamSnapshotFor("pause");
  const resumable = { ...snapshot, runLimits: { ...snapshot.runLimits, elapsedMs: 0, hardReachedAt: null } };
  const view = teamAttentionCardFor(resumable, null);
  assert.equal(view.extendHint, false);
  const text = textOf(renderCard(view));
  assert.match(text, /已到 4 小时运行上限/);
  assert.doesNotMatch(text, /延长或关闭上限后才能恢复/);
});

test("S-17/FD28: run and done show no card, and a review wins over a paused team", () => {
  assert.equal(teamAttentionCardFor(fixture.teamSnapshotFor("run"), null), null);
  assert.equal(teamAttentionCardFor(fixture.teamSnapshotFor("done"), null), null);
  assert.equal(teamAttentionCardFor(fixture.teamSnapshotFor("review"), null), null);
  const both = teamAttentionCardFor(fixture.teamSnapshotFor("pause"), review);
  assert.equal(both.kind, "review");
  const lane = harness.render(createElement(TeamAttentionLane, { sessionId: "team-canvas", card: both }));
  assert.equal(countOf(lane, "data-kind="), 1, "the lane never holds two cards");
  assert.equal(lane.includes('data-testid="team-paused-card"'), false);
});

test("the lane mounts the one card in its own root and renders nothing without a card", () => {
  assert.equal(harness.render(createElement(TeamAttentionLane, { sessionId: "team-canvas", card: null })), "");
  assert.equal(harness.render(createElement(TeamAttentionLane, { sessionId: "team-canvas", card: teamAttentionCardFor(fixture.teamSnapshotFor("run"), null) })), "");
  const lane = harness.render(createElement(TeamAttentionLane, { sessionId: "team-canvas", card: pausedView }));
  assert.match(lane, /data-testid="team-attention-lane"/);
  assert.equal(countOf(lane, 'data-testid="team-attention-lane"'), 1);
  assert.match(textOf(lane), /恢复团队/);
});

test("B-02: resuming is the shared state — the card disables its button and reads 正在保存…", () => {
  const html = renderCard(pausedView, { resuming: true });
  const text = textOf(html);
  assert.match(text, /正在保存…/);
  assert.doesNotMatch(text, /恢复团队/);
  assert.match(html, /disabled=""/);
  const reviewHtml = renderCard(teamAttentionCardFor(null, review));
  assert.doesNotMatch(reviewHtml, /disabled=""/, "审阅阵容 never waits on the resume action");
});

test("B-02: useTeamResume is the one action, and both surfaces take it from that module", async () => {
  let captured = null;
  const Probe = () => { captured = useTeamResume("team-canvas"); return null; };
  harness.render(createElement(Probe));
  assert.equal(typeof captured.resume, "function");
  assert.equal(captured.resuming, false);
  await captured.resume();
  assert.equal(harness.control.resumeCalls, 1, "the shared action sends one resume request");

  const server = await createServer({
    root: fileURLToPath(new URL("..", import.meta.url)),
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false },
    esbuild: { jsx: "automatic" },
    appType: "custom",
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const graph = server.environments.ssr.moduleGraph;
    for (const entry of ["/src/components/workpanel/TeamPanel.tsx", "/src/features/chat/transcript/TeamAttentionCard.tsx"]) {
      await server.transformRequest(entry, { ssr: true });
    }
    const importers = [];
    for (const node of graph.idToModuleMap.values()) {
      if (node.importedModules && [...node.importedModules].some((dep) => dep.url === RESUME_HOOK)) importers.push(node.url);
    }
    assert.deepEqual(importers.sort(), [
      "/src/components/workpanel/TeamPanel.tsx",
      "/src/features/chat/transcript/TeamAttentionCard.tsx",
    ]);
  } finally {
    await server.close();
  }
});

test.after(async () => { await harness.close(); });
