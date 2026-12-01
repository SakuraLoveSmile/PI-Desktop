import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register(new URL("./helpers/ts-import-hooks.mjs", import.meta.url));
const { api } = await import("../src/lib/api.ts");
const { createEventsSlice } = await import("../src/stores/slices/events-slice.ts");
const { createSessionSlice } = await import("../src/stores/slices/session-slice.ts");
const { createSessionRuntime } = await import("../src/stores/runtime/session-runtime.ts");

const sessionId = "goal-session";
const running = {
  id: "proposal", kind: "goal", sessionId, executionId: "execution", status: "approved",
  executionState: "running", createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:10Z",
};
const completed = { ...running, executionState: "completed" };
const snapshot = (row) => ({ state: "inactive", plans: [], history: [row] });

function fixture(t) {
  let state = {
    activeSessionId: sessionId, sessions: [{ id: sessionId, mode: "agent" }], isRunning: false,
    runningSessions: {}, agentStatuses: {}, latestTurnResults: {}, sessionOutcomes: {},
    pendingPermissions: {}, pendingAsks: {}, askDrafts: {}, planHistory: {}, planningStates: {},
    pendingPlans: {}, planCheckpoints: {}, refreshSessions() {}, refreshQueuedPrompts() {},
  };
  const access = {
    get: () => state,
    set: (update) => { state = { ...state, ...(typeof update === "function" ? update(state) : update) }; },
  };
  const deps = {
    ...access, runtime: createSessionRuntime(access), sessionModeForPlanningState: () => "agent",
    withoutRecordKey: (items, key) => Object.fromEntries(Object.entries(items).filter(([id]) => id !== key)),
    triggerAutoTitleSummarization() {}, flushPendingSessionConfiguration() {},
  };
  Object.assign(state, createEventsSlice(deps), createSessionSlice(deps), {
    restorePendingInteractive() {}, refreshSessions() {},
  });
  state.handlePlansChanged({ sessionId, state: "inactive", proposal: running });
  const read = t.mock.method(api, "pendingPlans", async () => snapshot(completed));
  function event(turnId, value) { state.handleAgentEvent({ sessionId, turnId, ts: Date.now(), event: value }); }
  return { get: access.get, event, read };
}

test("reopening a settled Goal after a completed follow-up cannot resurrect its running flag", async (t) => {
  const f = fixture(t);
  for (const turn of ["goal", "follow-up"]) {
    f.event(turn, { type: "agent_start" });
    f.event(turn, { type: "agent_end", messageIds: [] });
  }
  assert.equal(f.get().runningSessions[sessionId], false);
  await f.get().restorePendingPlan(sessionId);
  assert.equal(f.get().runningSessions[sessionId], false);
  assert.equal(f.get().isRunning, false);
  assert.equal(f.get().planCheckpoints[sessionId].executionState, "completed");
});

test("a settled Goal releases the running flag announced by the plan itself", async (t) => {
  const f = fixture(t);
  assert.equal(f.get().runningSessions[sessionId], true);
  await f.get().restorePendingPlan(sessionId);
  assert.equal(f.get().runningSessions[sessionId], false);
});

test("a Goal settlement read crossing a newer turn start leaves the newer turn running", async (t) => {
  const f = fixture(t);
  let respond;
  f.read.mock.mockImplementation(() => new Promise(resolve => { respond = resolve; }));
  const read = f.get().restorePendingPlan(sessionId);
  f.event("ordinary", { type: "agent_start" });
  respond(snapshot(completed));
  await read;
  assert.equal(f.get().planCheckpoints[sessionId].executionState, "completed");
  assert.equal(f.get().runningSessions[sessionId], true);
  assert.equal(f.get().isRunning, true);
});

test("a host without history cannot reassert a cached running checkpoint after agent end", async (t) => {
  const f = fixture(t);
  f.event("goal", { type: "agent_end", messageIds: [] });
  f.read.mock.mockImplementation(async () => ({ state: "inactive", plans: [] }));
  await f.get().restorePendingPlan(sessionId);
  assert.equal(f.get().runningSessions[sessionId], false);
});

test("an inactive planning notice without execution state cannot revive an ended turn", (t) => {
  const f = fixture(t);
  f.event("goal", { type: "agent_end", messageIds: [] });
  f.get().handlePlansChanged({ sessionId, state: "inactive" });
  assert.equal(f.get().runningSessions[sessionId], false);
});

test("a running history snapshot returned after agent end cannot restart the finished turn", async (t) => {
  const f = fixture(t);
  let respond;
  f.read.mock.mockImplementation(() => new Promise(resolve => { respond = resolve; }));
  const read = f.get().restorePendingPlan(sessionId);
  f.event("goal", { type: "agent_end", messageIds: [] });
  respond(snapshot(running));
  await read;
  assert.equal(f.get().runningSessions[sessionId], false);
});
