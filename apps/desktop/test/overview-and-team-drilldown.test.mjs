import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const [englishLocaleSource, chineseLocaleSource] = await Promise.all([
  readFile(new URL("../../../packages/i18n/src/locales/en/index.ts", import.meta.url), "utf8"),
  readFile(new URL("../../../packages/i18n/src/locales/zh-CN/index.ts", import.meta.url), "utf8"),
]);

test("English and Chinese catalogs define all overview, member, and task detail keys", () => {
  const keys = [
    "memberDetail",
    "taskDetail",
    "back",
    "assignedTasks",
    "transcript",
    "noTranscript",
    "noAssignedTasks",
    "openInMain",
    "taskOwner",
    "taskReadiness",
    "teamOverview",
    "lead",
    "membersCount",
    "tasksProgress",
    "viewTeam",
  ];
  for (const key of keys) {
    assert.match(englishLocaleSource, new RegExp(`${key}:`));
    assert.match(chineseLocaleSource, new RegExp(`${key}:`));
  }
});
