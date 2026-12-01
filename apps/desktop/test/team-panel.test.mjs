import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  isKnownWorkPanelTab,
  teamWorkPanelTab,
} from "../src/lib/work-panel-tabs.ts";

const [workPanelSource, tabsSource] = await Promise.all([
  readFile(
    new URL("../src/components/workpanel/WorkPanel.tsx", import.meta.url),
    "utf8",
  ),
  readFile(
    new URL("../src/lib/work-panel-tabs.ts", import.meta.url),
    "utf8",
  ),
]);

test("work-panel-tabs supports team tab kind", () => {
  assert.match(tabsSource, /\|\s*"team"/);
  const tab = teamWorkPanelTab("session-123");
  assert.equal(tab.kind, "team");
  assert.equal(tab.resource, "session-123");
  assert.equal(tab.id, "team:session-123");
  assert.ok(isKnownWorkPanelTab(tab));
});

test("WorkPanel mounts TeamWorkPanelSurface for team tabs and registers team tool", () => {
  assert.match(workPanelSource, /<TeamWorkPanelSurface/);
  assert.match(workPanelSource, /activeTab\?\.kind === "team"/);
  assert.match(workPanelSource, /team:\s*IconUsers/);
  assert.match(workPanelSource, /teamWorkPanelTab/);
  assert.match(workPanelSource, /localTeamSessionId\(activeSession\)/);
});
