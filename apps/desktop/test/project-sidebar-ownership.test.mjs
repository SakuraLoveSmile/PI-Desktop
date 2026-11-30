import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register(new URL("./helpers/ts-import-hooks.mjs", import.meta.url));
const { createProjectSlice } = await import("../src/stores/slices/project-slice.ts");
const helpers = await import("../src/stores/helpers/store-helpers.ts");
const { api } = await import("../src/lib/api.ts");

function setup(t, groups = [], initial = {}) {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  t.after(() => { globalThis.localStorage = previousStorage; });
  t.mock.method(api, "setProject", async (path) => ({ workspace: { path, name: path.slice(1) } }));
  t.mock.method(api, "listProjectGroups", async () => ({ groups }));
  t.mock.method(api, "clearProject", async () => ({}));
  t.mock.method(api, "getOnboarding", async () => ({}));
  let state = { openProjectPaths: [], openProjects: [], projectMeta: {}, resetWorkPanelContext() {}, ...initial };
  let intent = 0;
  const slice = createProjectSlice({
    ...helpers,
    get: () => state,
    set: (update) => { state = { ...state, ...(typeof update === "function" ? update(state) : update) }; },
    persistCurrentSidebar() {},
    runtime: {
      beginNavigationIntent: () => ++intent,
      navigationIntentIsCurrent: (current) => current === intent,
      isSessionSelectionForIntent: () => false,
    },
  });
  Object.assign(state, slice);
  return { slice, state: () => state };
}

test("closing an explicitly opened project skips automatic workspaces and forgets the explicit open", async (t) => {
  const { slice, state } = setup(t);
  await slice.activateProject("/manual");
  await slice.openProjectPath("/automatic");
  await slice.activateProject("/other");
  assert.equal(state().projectMeta["/manual"].explicitlyOpened, true);
  assert.equal(state().projectMeta["/automatic"], undefined);
  await slice.closeProjectPath("/other");
  assert.equal(state().workspace.path, "/manual");
  assert.equal(state().projectMeta["/other"].explicitlyOpened, undefined);
  await slice.closeProjectPath("/manual");
  assert.equal(state().workspace, null);
  assert.deepEqual(state().openProjectPaths, ["/automatic"]);
});

const website = { id: "website", name: "Website", primaryPath: "/www", legacy: false,
  roots: ["/www", "/assets"].map((path, position) => ({ path, position, name: path.slice(1) })) };

test("closing the only visible project skips every open root of an archived row", async (t) => {
  const { slice, state } = setup(t, [website], { projectMeta: { "/www": { archived: true } },
    openProjectPaths: ["/www", "/assets"] });
  await slice.activateProject("/other");
  await slice.closeProjectPath("/other");
  assert.equal(state().workspace, null);
  assert.deepEqual(state().openProjectPaths, ["/www", "/assets"]);
});

test("a row closes both roots in one navigation and archives a lone secondary root", async (t) => {
  const { slice, state } = setup(t, [website]);
  await slice.activateProject("/other");
  await slice.openProjectPath("/www");
  await slice.openProjectPath("/assets");
  const calls = api.setProject.mock.callCount();
  await slice.closeProject(["/www", "/assets"]);
  assert.deepEqual(state().openProjectPaths, ["/other"]);
  assert.equal(state().workspace.path, "/other");
  assert.equal(api.setProject.mock.callCount(), calls + 1);
  await slice.openProjectPath("/assets");
  await slice.archiveProject(["/assets"]);
  assert.equal(state().workspace.path, "/other");
  assert.equal(state().projectMeta["/assets"].archived, true);
  assert.notEqual(state().projectMeta["/www"]?.archived, true);
});

test("manual and import recovery retain archived legacy tabs without revealing unrelated tabs", (t) => {
  const { slice, state } = setup(t, [], { openProjectPaths: ["/manual", "/imported", "/auto"],
    projectMeta: { "/manual": { archived: true }, "/imported": { archived: true } } });
  slice.restoreProject("/manual");
  slice.restoreProjects(["/imported", "/auto"]);
  assert.equal(state().projectMeta["/manual"].explicitlyOpened, true);
  assert.equal(state().projectMeta["/imported"].explicitlyOpened, true);
  assert.equal(state().projectMeta["/auto"], undefined);
});

test("restoring a closed archive row adds it back to the sidebar without switching the workspace", (t) => {
  const { slice, state } = setup(t, [], { openProjectPaths: ["/current"], activeProjectPath: "/current",
    projectMeta: { "/closed": { archived: true } } });
  slice.restoreProject("/closed");
  assert.deepEqual(state().openProjectPaths, ["/current", "/closed"]);
  assert.equal(state().activeProjectPath, "/current");
});

test("a newer navigation supersedes a group close before a fallback is activated", async (t) => {
  const { slice, state } = setup(t, [website]);
  await slice.activateProject("/other");
  await slice.openProjectPath("/assets");
  let finish;
  api.listProjectGroups.mock.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  const closed = slice.closeProject(["/www", "/assets"]);
  await slice.activateProject("/chosen");
  finish({ groups: [website] });
  assert.equal(await closed, false);
  assert.equal(state().workspace.path, "/chosen");
  assert.ok(state().openProjectPaths.includes("/assets"));
});
