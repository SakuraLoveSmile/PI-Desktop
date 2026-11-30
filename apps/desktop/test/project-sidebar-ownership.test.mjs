import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register(new URL("./helpers/ts-import-hooks.mjs", import.meta.url));
const { createProjectSlice } = await import("../src/stores/slices/project-slice.ts");
const helpers = await import("../src/stores/helpers/store-helpers.ts");
const { api } = await import("../src/lib/api.ts");

test("closing an explicitly opened project skips automatic workspaces and forgets the explicit open", async (t) => {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  t.after(() => { globalThis.localStorage = previousStorage; });
  t.mock.method(api, "setProject", async (path) => ({ workspace: { path, name: path.slice(1) } }));
  t.mock.method(api, "listProjectGroups", async () => ({ groups: [] }));
  t.mock.method(api, "clearProject", async () => ({}));
  t.mock.method(api, "getOnboarding", async () => ({}));
  let state = { openProjectPaths: [], openProjects: [], projectMeta: {}, resetWorkPanelContext() {} };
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
  await slice.activateProject("/manual");
  await slice.openProjectPath("/automatic");
  await slice.activateProject("/other");
  assert.equal(state.projectMeta["/manual"].explicitlyOpened, true);
  assert.equal(state.projectMeta["/automatic"], undefined);
  await slice.closeProjectPath("/other");
  assert.equal(state.workspace.path, "/manual");
  assert.equal(state.projectMeta["/other"].explicitlyOpened, undefined);
  await slice.closeProjectPath("/manual");
  assert.equal(state.workspace, null);
  assert.deepEqual(state.openProjectPaths, ["/automatic"]);
});
