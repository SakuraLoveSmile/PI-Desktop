/**
 * SPEC §7.2 S-15 and §7.3 B-03/B-04 for the confirm-the-team view. The pointer and
 * keyboard path (activating a chip, editing a route, confirming) is driven by the
 * Electron fidelity harness, so this file covers what rendered markup can prove:
 * the view contains the proposal and nothing else, each expert row owns one tag and
 * one route chip, the chip is a real dialog trigger, and review errors land under
 * the strip.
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
const LANG = "zh-CN";
await i18n.init({ lng: LANG, fallbackLng: LANG, resources: { [LANG]: { translation: catalogs[LANG] } } });
const { TeamReviewView } = await server.ssrLoadModule("/src/components/workpanel/team/TeamReviewView.tsx");
const canvas = await server.ssrLoadModule("/test/fixtures/team-canvas.ts");

const review = canvas.reviewFor("review");
const reason = canvas.decisionFor("review").reason;
const providers = Object.entries(canvas.PROVIDER_NAMES).map(([id, label]) => ({
  id,
  label,
  models: Object.entries(canvas.MODEL_IDS)
    .filter(([name]) => canvas.PROVIDER_IDS[name] === id)
    .map(([name, modelId]) => ({ id: modelId, label: name })),
}));

const render = (props) => renderToStaticMarkup(createElement(I18nextProvider, { i18n },
  createElement(TeamReviewView, {
    members: review.members,
    pending: true,
    reason,
    errors: [],
    routeError: null,
    saving: false,
    confirming: false,
    cancelling: false,
    blocked: false,
    providers,
    thinkingLevelsFor: () => ["omit", "low", "medium", "high"],
    modelLabel: (_providerId, modelId) => canvas.modelLabelFor(modelId),
    onSelect: () => {},
    onConfirm: () => {},
    onCancel: () => {},
    onOpenPanorama: () => {},
    onRefresh: () => {},
    ...props,
  })));

/** Each expert row runs from its own test hook to the next row (or to the footer). */
const rowsOf = (html) => html.split('data-testid="team-review-expert"').slice(1);
const countOf = (text, needle) => text.split(needle).length - 1;
/** The text content of the first button inside a chunk, tags stripped. */
const buttonText = (chunk) => {
  const start = chunk.indexOf(">", chunk.indexOf("<button")) + 1;
  return chunk.slice(start, chunk.indexOf("</button>", start)).replace(/<[^>]+>/g, "").trim();
};
const chipLabel = (selection) => i18n.t("team.review.routeChip", {
  model: canvas.modelLabelFor(selection.modelId),
  thinking: catalogs[LANG].team.review.thinkingLevel[selection.thinkingLevel],
});

test("S-15: the confirm view is the proposal alone — no member, task or progress sections", () => {
  const html = render();
  for (const retired of ["team-members-heading", "team-member-row", "team-member-lead",
    "team-tasks-heading", "team-task-row", "team-task-group", "team-progress-bar"]) {
    assert.equal(html.includes(retired), false, `the confirm view must not render ${retired}`);
  }
  assert.match(html, /data-testid="team-launch-review"/);
  assert.equal(countOf(html, 'data-testid="team-review-strip"'), 1);
  assert.match(html, /负责人提议 4 位专家组队/);
  assert.match(html, /确认后才会创建成员并开始派发/);
  assert.equal(countOf(html, 'data-testid="team-review-reason"'), 1);
  assert.match(html, /“存储引擎、并发和测试三块可以并行，需要分工。”/);
  assert.match(html, /负责人的理由/);
  assert.match(html, /提议专家/);
  assert.match(html, /<span class="team-wb-count">4<\/span>/);
  assert.match(html, /data-testid="team-workbench-header"/);
  assert.match(html, /data-testid="team-status-line" data-state="review"/);
  assert.match(html, /等待你确认阵容/);
});

test("S-15: one row per proposed expert, each with one tag and one route chip", () => {
  const html = render();
  const rows = rowsOf(html);
  assert.equal(rows.length, review.members.length);
  assert.equal(rows.length, 4);
  review.members.forEach((member, index) => {
    const row = rows[index];
    assert.match(row, new RegExp(`data-member="${member.name}"`));
    assert.equal(countOf(row, "team-pixel-avatar"), 1, `${member.name} has one avatar`);
    assert.match(row, /width:calc\(20px \* var\(--font-scale\)\)/);
    assert.equal(countOf(row, 'class="team-rv-tag"'), 1, `${member.name} has one tag`);
    assert.ok(row.includes(member.presentation.displayName), `${member.name} names its expert`);
    assert.ok(row.includes(member.description), `${member.name} shows its duty`);
    assert.equal(countOf(row, 'data-testid="team-review-route-chip"'), 1, `${member.name} has one chip`);
    assert.equal(buttonText(row), chipLabel(member.selection), `${member.name} chip names its route`);
  });
  const tags = rows.map((row) => row.match(/class="team-rv-tag">([^<]*)</)[1]);
  assert.deepEqual(tags, review.members.map((member) => member.memberSessionId
    ? catalogs[LANG].team.review.reusedMember
    : catalogs[LANG].team.review.newMember));
  const chips = rows.map((row) => buttonText(row));
  assert.ok(chips.includes("Claude Sonnet 4.5 · 中"), chips.join(" | "));
  assert.equal(html.includes("<select"), false, "no route select is drawn until a chip is activated");
});

test("S-15 and B-04: the footer holds the cancel action and the one primary confirm button", () => {
  const html = render();
  const foot = html.slice(html.indexOf('<footer class="team-rv-foot"'));
  assert.match(html, /<footer class="team-rv-foot"/);
  assert.equal(countOf(html, 'data-testid="team-launch-review-cancel-btn"'), 1);
  assert.equal(countOf(html, 'data-testid="team-launch-review-confirm-btn"'), 1);
  assert.match(foot, /取消提议/);
  assert.match(foot, /确认并启动 4 位专家/);
  assert.equal(countOf(html, "btn-primary"), 1, "the view has exactly one primary button");
  assert.equal(countOf(foot, "btn-primary"), 1);
  assert.match(render({ confirming: true }), /确认中/);
  assert.match(render({ cancelling: true }), /取消中/);
});

test("B-03: the chip is a dialog trigger, and review errors render under the strip", () => {
  const html = render();
  const chipTag = html.slice(html.indexOf('data-testid="team-review-route-chip"') - 200);
  const open = chipTag.indexOf("<button");
  const chip = chipTag.slice(open, chipTag.indexOf(">", open) + 1);
  assert.match(chip, /^<button/);
  assert.match(chip, /aria-haspopup="dialog"/);
  assert.match(chip, /aria-expanded="false"/);
  assert.equal(countOf(html, 'role="dialog"'), 0, "no popover is open in the resting view");
  const conflict = catalogs[LANG].team.review.conflict;
  const withError = render({ errors: [conflict] });
  assert.match(withError, /<p class="team-rv-error" role="alert">/);
  const stripAt = withError.indexOf('data-testid="team-review-strip"');
  const errorAt = withError.indexOf(conflict);
  const reasonAt = withError.indexOf('data-testid="team-review-reason"');
  assert.ok(stripAt > -1 && errorAt > stripAt && reasonAt > errorAt,
    "the error line sits between the strip and the reason block");
});

test.after(async () => { await server.close(); });
