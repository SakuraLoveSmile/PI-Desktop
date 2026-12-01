/**
 * Renders the real Team surfaces over the design fixture. Only the external
 * boundaries are replaced: the IPC api, the snapshot reader, the store and the
 * clock. Everything below them is the component the app ships.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import i18n from "i18next";
import { I18nextProvider } from "react-i18next";
import { catalogs } from "@pi-desktop/i18n";
import { createServer } from "vite";

const root = fileURLToPath(new URL("../..", import.meta.url));

export async function createTeamHarness() {
  const control = {
    snapshot: null, loading: false, error: null,
    providers: [], providerModels: {}, resumeCalls: 0, toasts: [],
    teamSessionId: "team-canvas",
  };
  globalThis.__teamHarness = control;
  const stubs = new Map([
    ["src/lib/api.ts",
      "export const api = {"
      + " teamResume: async () => { globalThis.__teamHarness.resumeCalls += 1; },"
      + " getTeamSnapshot: async () => globalThis.__teamHarness.snapshot,"
      + " updateTeamLaunchReview: async () => ({ review: globalThis.__teamHarness.snapshot.review }),"
      + " confirmTeamLaunchReview: async () => ({ review: globalThis.__teamHarness.snapshot.review }),"
      + " cancelTeamLaunchReview: async () => ({ review: globalThis.__teamHarness.snapshot.review }),"
      + " onTeamChanged: () => () => {}, onHostStatus: () => () => {},"
      + " };"],
    ["src/hooks/useTeamSnapshot.ts",
      "export function useTeamSnapshot() {"
      + " const harness = globalThis.__teamHarness;"
      + " return { snapshot: harness.snapshot, loading: harness.loading, error: harness.error,"
      + " refresh: () => Promise.resolve(), lastSuccessAt: 1 };"
      + " }"],
    ["src/hooks/useTeamExecutionReview.ts",
      "export function executionTeamId() { return globalThis.__teamHarness.teamSessionId; }"
      + " export function userTeamLaunchReview(review) { return review ?? undefined; }"],
    ["src/stores/app-store.ts",
      "const stateOf = () => ({"
      + " sessions: [{ id: globalThis.__teamHarness.teamSessionId, mode: \"agent\", executionProfile: \"team\", source: \"desktop\" }],"
      + " planCheckpoints: {},"
      + " providers: globalThis.__teamHarness.providers,"
      + " providerModels: globalThis.__teamHarness.providerModels,"
      + " activeSessionId: globalThis.__teamHarness.teamSessionId,"
      + " showToast: (message) => { globalThis.__teamHarness.toasts.push(message); },"
      + " getState() { return stateOf(); },"
      + " });"
      + " export const useAppStore = (selector) => selector(stateOf());"
      + " useAppStore.getState = () => stateOf();"],
    ["src/features/chat/activity/use-subagent-clock.ts",
      "export function useSubagentClock() { return Date.parse(\"2026-12-01T04:00:00.000Z\"); }"],
  ]);
  const stubPlugin = {
    name: "team-harness-stubs",
    enforce: "pre",
    resolveId(source, importer) {
      if (source.endsWith("canvas-data.json")) {
        return path.join(root, "..", "..", "docs/design/expert-team/2026-12-01/fixtures/canvas-data.json");
      }
      if (!importer || source.startsWith("\u0000") || !source.startsWith(".")) return null;
      const resolved = path.resolve(path.dirname(importer), source);
      for (const target of stubs.keys()) {
        const full = path.join(root, target);
        if (resolved === full || resolved === full.replace(/\.tsx?$/, "")) return "\u0000stub:" + target;
      }
      return null;
    },
    load(id) {
      return id.startsWith("\u0000stub:") ? stubs.get(id.slice(6)) : null;
    },
  };
  const server = await createServer({
    root,
    configFile: false,
    plugins: [stubPlugin],
    server: { middlewareMode: true, hmr: false, ws: false, fs: { allow: [root, path.resolve(root, "../..")] } },
    esbuild: { jsx: "automatic" },
    appType: "custom",
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  await i18n.init({ lng: "zh-CN", resources: {
    en: { translation: catalogs.en },
    "zh-CN": { translation: catalogs["zh-CN"] },
  } });
  const render = (element) => renderToStaticMarkup(createElement(I18nextProvider, { i18n }, element));
  const fixture = await server.ssrLoadModule("/test/fixtures/team-canvas.ts");
  return {
    control, render, fixture, i18n,
    load: (file) => server.ssrLoadModule(file),
    async close() { await server.close(); },
    useSnapshot(name) { control.snapshot = fixture.teamSnapshotFor(name); return control.snapshot; },
  };
}

const ENTITIES = { "&quot;": String.fromCharCode(34), "&lt;": "<", "&gt;": ">", "&amp;": "&", "&#x27;": String.fromCharCode(39) };

/** The tag-stripped, entity-decoded text of a rendered fragment, for copy assertions. */
export function textOf(html) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(quot|lt|gt|amp|#x27);/g, (match) => ENTITIES[match])
    .replace(/\s+/g, " ")
    .trim();
}

/** True when every marker appears, in the given order, in the rendered markup. */
export function ordered(html, ...markers) {
  let cursor = -1;
  for (const marker of markers) {
    const at = html.indexOf(marker, cursor + 1);
    if (at < 0) return false;
    cursor = at;
  }
  return true;
}

export function countOf(html, marker) {
  return html.split(marker).length - 1;
}
