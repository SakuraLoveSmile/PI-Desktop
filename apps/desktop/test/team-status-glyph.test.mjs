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
await i18n.init({ lng: "en", resources: { en: { translation: catalogs.en } } });
const { TeamStatusGlyph, glyphStateForMemberPhase } = await server.ssrLoadModule(
  "/src/components/workpanel/team/TeamStatusGlyph.tsx",
);
const { TeamTaskTabHeader } = await server.ssrLoadModule("/src/components/workpanel/team/TeamTaskTab.tsx");
const render = (element) => renderToStaticMarkup(createElement(I18nextProvider, { i18n }, element));

test("S-18: every team state draws the one shared glyph, and a running one is the spinner", () => {
  for (const state of ["in_progress", "completed", "failed", "blocked", "pending", "cancelled", "paused"]) {
    const html = render(createElement(TeamStatusGlyph, { state }));
    assert.match(html, /data-team-glyph="true"/, state);
    assert.match(html, new RegExp(`data-state="${state}"`), state);
    if (state === "in_progress") {
      assert.match(html, /class="team-glyph-spin"/);
      assert.doesNotMatch(html, /<svg/);
    } else {
      assert.doesNotMatch(html, /team-glyph-spin/, state);
      assert.match(html, /<svg/, state);
    }
  }
});

test("a glyph names its state for a reader, and stays decorative where the row already says it", () => {
  assert.match(render(createElement(TeamStatusGlyph, { state: "failed" })), /role="img" aria-label="Failed"/);
  assert.match(render(createElement(TeamStatusGlyph, { state: "paused" })), /role="img" aria-label="Paused"/);
  const decorative = render(createElement(TeamStatusGlyph, { state: "failed", decorative: true }));
  assert.match(decorative, /aria-hidden="true"/);
  assert.doesNotMatch(decorative, /role="img"/);
  assert.doesNotMatch(decorative, /aria-label=/);
});

test("member phases map onto the same six task states", () => {
  assert.equal(glyphStateForMemberPhase("running"), "in_progress");
  assert.equal(glyphStateForMemberPhase("paused"), "paused");
  assert.equal(glyphStateForMemberPhase("completed"), "completed");
  assert.equal(glyphStateForMemberPhase("failed"), "failed");
  assert.equal(glyphStateForMemberPhase("idle"), "pending");
  assert.equal(glyphStateForMemberPhase("provisioning"), "pending");
});

test("S-18: the task tab header carries the shared glyph next to its status word", () => {
  const row = { task: { taskId: "task-2", subject: "实现 WAL 与崩溃恢复", status: "in_progress" }, ordinal: 2, state: "in_progress" };
  const owner = { sessionId: "member-lin", handle: "lin", displayName: "小林", role: "executor", phase: "running", paused: false };
  const html = render(createElement(TeamTaskTabHeader, { row, owner, task: row.task, briefOpen: true,
    onToggleBrief: () => {}, onOpenMember: () => {}, onSelectSession: () => {} }));
  assert.match(html, /team-work-tab-status" data-state="in_progress"/);
  assert.match(html, /data-team-glyph="true"/);
  assert.match(html, /data-state="in_progress"/);
  assert.match(html, /In progress/);
  assert.doesNotMatch(html, /IconLoader/);
});

test.after(async () => { await server.close(); });
