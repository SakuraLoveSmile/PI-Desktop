import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createServer } from "vite";

const server = await createServer({
  root: fileURLToPath(new URL("..", import.meta.url)),
  configFile: false,
  server: { middlewareMode: true, hmr: false, ws: false },
  esbuild: { jsx: "automatic" },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});

const presentation = await server.ssrLoadModule("/src/lib/team-presentation.ts");
const translate = (key) => key;

const member = (name, phase, extra = {}) => ({
  teamSessionId: "team-1",
  memberSessionId: `member-${name}`,
  name,
  contextKind: "fresh",
  phase,
  createdAt: `2026-12-01T00:00:0${extra.order ?? 0}Z`,
  updatedAt: "2026-12-01T00:10:00Z",
  ...extra,
});

test("B-12: a paused team presents running members as paused, never as running", () => {
  assert.equal(presentation.memberVisualPhase(member("lin", "running"), true), "paused");
  assert.equal(presentation.memberVisualPhase(member("lin", "running"), false), "running");
  for (const phase of ["failed", "completed", "idle", "provisioning"]) {
    assert.equal(presentation.memberVisualPhase(member("lin", phase), true), phase);
  }
  assert.equal(presentation.memberPhaseLabelKey(member("lin", "running"), true), "team.pausedBadge");
  assert.equal(presentation.memberPhaseLabelKey(member("lin", "running"), false), "team.phase.running");
  assert.equal(translate(presentation.memberPhaseLabelKey(member("lin", "running"), true)), "team.pausedBadge");
});

test("members read in visible-phase order and keep roster order for ties", () => {
  const roster = [
    member("done-first", "completed", { order: 1 }),
    member("running-one", "running", { order: 2 }),
    member("provisioning-one", "provisioning", { order: 3 }),
    member("failed-one", "failed", { order: 4 }),
    member("idle-one", "idle", { order: 5 }),
    member("running-two", "running", { order: 6 }),
  ];
  assert.deepEqual(
    presentation.orderTeamMembers(roster, true).map((item) => item.name),
    ["running-one", "running-two", "failed-one", "idle-one", "provisioning-one", "done-first"],
  );
  assert.deepEqual(
    presentation.orderTeamMembers(roster, false).map((item) => item.name),
    ["running-one", "running-two", "failed-one", "idle-one", "provisioning-one", "done-first"],
  );
});

test("the pause rule only rewrites the running phase", () => {
  const roster = [member("a", "completed", { order: 1 }), member("b", "running", { order: 2 })];
  assert.deepEqual(presentation.orderTeamMembers(roster, true).map((item) => item.name), ["b", "a"]);
});

test.after(async () => { await server.close(); });
