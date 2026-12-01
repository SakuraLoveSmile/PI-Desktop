import assert from "node:assert/strict";
import { createElement } from "react";
import test from "node:test";
import { slotSsr } from "./helpers/slot-ssr.mjs";

// Vite SSR reads the initial Zustand snapshot. Restore it after each session fixture.
async function workspace(t, session, runningSessions = {}) {
  const ssr = await slotSsr(t);
  const { ComposerWorkspaceContext } = await ssr.load("/src/features/chat/composer/ComposerWorkspaceContext.tsx");
  const { useAppStore } = await ssr.load("/src/stores/app-store.ts");
  const initial = useAppStore.getInitialState();
  const saved = { ...initial };
  Object.assign(initial, { activeSessionId: session.id, sessions: [session], runningSessions });
  try {
    return ssr.render(createElement(ComposerWorkspaceContext));
  } finally {
    Object.assign(initial, saved);
  }
}
const local = { id: "local", source: "desktop", projectPath: "/isolated/project-a", projectName: "Project A" };

test("idle workspace exposes the project, location and branch menus", async (t) => {
  const html = await workspace(t, local);
  assert.match(html, /Project A/);
  assert.equal(html.match(/class="[^"]*composer-footer-trigger/g)?.length, 3);
  assert.doesNotMatch(html, /composer-top-strip-toggle|aria-description=/);
});

test("a running workspace keeps all three menus visible with scoped restriction reasons", async (t) => {
  const html = await workspace(t, local, { local: true });
  assert.match(html, /Project A/);
  assert.equal(html.match(/class="[^"]*composer-footer-trigger/g)?.length, 3);
  assert.equal(html.match(/aria-description="A task is running/g)?.length, 2);
  assert.doesNotMatch(html, /composer-top-strip-toggle|composer-footer-lock/);
});

test("a remote workspace exposes its own location and omits the local branch", async (t) => {
  const html = await workspace(t, { ...local, source: "remote", projectName: "Hosted project" });
  assert.match(html, /Hosted project/);
  assert.match(html, /Remote/);
  assert.equal(html.match(/class="[^"]*composer-footer-trigger/g)?.length, 2);
  assert.doesNotMatch(html, /composer-top-strip-toggle/);
});
