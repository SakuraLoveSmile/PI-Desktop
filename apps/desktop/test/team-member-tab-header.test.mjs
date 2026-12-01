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
await i18n.init({ lng: "zh-CN", resources: {
  en: { translation: catalogs.en },
  "zh-CN": { translation: catalogs["zh-CN"] },
} });
const { TeamMemberTabHeader } = await server.ssrLoadModule("/src/components/workpanel/team/TeamMemberTabHeader.tsx");
const { projectMemberIdentities } = await server.ssrLoadModule("/src/lib/team-presentation.ts");
const fixture = await server.ssrLoadModule("/test/fixtures/team-canvas.ts");

const render = (element) => renderToStaticMarkup(createElement(I18nextProvider, { i18n }, element));

const member = fixture.membersFor("run").find((item) => item.memberSessionId === "member-lin");
const identity = projectMemberIdentities([member], false)[0];

const renderHeader = (extra = {}) => render(createElement(TeamMemberTabHeader, {
  identity,
  modelLabel: "Claude Sonnet 4.5",
  providerName: "Anthropic",
  contextKind: "fork",
  phase: "running",
  ...extra,
}));

/** The tag-stripped text of a rendered fragment. */
const textOf = (html) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

test("S-21: the member tab shows the model · context meta line between identity and status", () => {
  assert.equal(member.contextKind, "fork", "fixture 小林 opens a forked context");
  const html = renderHeader();
  assert.match(html, /data-testid="team-member-tab-meta"/);
  const metaAt = html.indexOf('data-testid="team-member-tab-meta"');
  const metaTag = html.slice(html.lastIndexOf("<", metaAt), html.indexOf(">", metaAt) + 1);
  const metaText = textOf(html.slice(html.indexOf(">", metaAt) + 1, html.indexOf("</span>", metaAt)));
  assert.equal(metaText, "Claude Sonnet 4.5 · 分叉");
  assert.match(metaTag, /title="Anthropic"/, "the provider is the tooltip, never inline");
  assert.equal(textOf(html).includes("Anthropic"), false);
  const identityAt = html.indexOf("team-work-tab-identity");
  const statusAt = html.indexOf('class="team-work-tab-status"');
  assert.ok(identityAt >= 0 && identityAt < metaAt && metaAt < statusAt, "row 1 reads identity, meta, status");
  assert.equal(html.split('data-testid="team-member-tab-meta"').length - 1, 1, "one meta line");
});

test("S-21: the status is the one shared glyph, and no loader spinner remains", () => {
  const html = renderHeader();
  assert.match(html, /data-team-glyph="true"/);
  assert.match(html, /data-state="in_progress"/);
  assert.match(textOf(html), /进行中/);
  assert.doesNotMatch(html, /lucide-loader/);
  assert.doesNotMatch(html, /animate-spin/);
  const paused = renderHeader({ phase: "paused" });
  assert.match(paused, /data-state="paused"/);
  assert.match(textOf(paused), /已暂停/);
  assert.match(paused, /Claude Sonnet 4\.5 · 分叉/, "the meta line survives a paused team");
});

test("M-META appears only when the member has a model", () => {
  const html = renderHeader({ modelLabel: undefined });
  assert.equal(html.includes('data-testid="team-member-tab-meta"'), false);
  assert.match(html, /team-work-tab-status/);
});

test("the rest of the header keeps the identity, the connector, the title and open-in-main", () => {
  const html = render(createElement(TeamMemberTabHeader, {
    identity, modelLabel: "Claude Sonnet 4.5", providerName: "Anthropic", contextKind: "fork", phase: "running",
    focusSubject: "实现 WAL 与崩溃恢复", onOpenTask() {}, onSelectSession() {},
  }));
  assert.match(textOf(html), /执行者 小林/);
  assert.match(html, /team-work-tab-connector/);
  assert.match(textOf(html), /实现 WAL 与崩溃恢复/);
  assert.match(html, /aria-label="在主窗口打开"/);
  assert.doesNotMatch(html, /disabled=""/, "open-in-main is enabled when the session can open");
});

test.after(async () => { await server.close(); });
