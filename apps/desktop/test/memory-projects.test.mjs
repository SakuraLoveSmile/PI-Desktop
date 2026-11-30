import assert from "node:assert/strict";
import test from "node:test";
import { buildSidebarMemoryProjects, collapseMemoryProjectGroups, memoryProjectForPath, retainedSidebarPaths } from "../src/lib/memory-projects.ts";

import { visibleSidebarProjects } from "../src/lib/sidebar-session-groups.ts";
import { buildProjectIndex, relatedProjectSessions } from "../src/lib/project-archive.ts";

const memoryProject = { id: "music", name: "Music", primaryPath: "/repos/music",
  paths: ["/repos/music", "/worktrees/music/review", "/pool/music/slot-3"] };
const groups = memoryProject.paths.map((path, index) => ({ id: `group-${index}`,
  name: index ? "slot-3" : "Music", primaryPath: path, roots: [{ path, name: "checkout", position: 0 }],
  memoryProject, pinned: false, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }));
const sessions = [...memoryProject.paths, "/repos/another-music"].map((projectPath, index) => ({
  id: `session-${index}`, title: `Task ${index}`, projectPath, projectName: "Music", mode: "agent",
  createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-02T00:00:00.000Z",
}));

test("opening a worktree exposes its shared project and all related tasks without rebinding sessions", () => {
  const originalPaths = sessions.map((session) => session.projectPath);
  const entries = buildSidebarMemoryProjects({ groups, openPaths: ["/pool/music/slot-3"],
    workspaces: [{ path: "/pool/music/slot-3", name: "slot-3" }], sessions,
    activePath: "/pool/music/slot-3", projectMeta: {} });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].path, "/repos/music");
  assert.equal(entries[0].actionPath, "/pool/music/slot-3");
  assert.equal(entries[0].groupId, "group-2");
  assert.equal(entries[0].name, "Music");
  assert.equal(entries[0].active, true);
  assert.deepEqual(entries[0].sessions.map((session) => session.id), ["session-0", "session-1", "session-2"]);
  assert.deepEqual(sessions.map((session) => session.projectPath), originalPaths);
  assert.equal(buildSidebarMemoryProjects({ groups, openPaths: [], workspaces: [], sessions,
    activePath: null, projectMeta: {} }).length, 0);
});

test("display grouping selects the real primary group without adding tool roots", () => {
  const collapsed = collapseMemoryProjectGroups([...groups].reverse());
  assert.equal(collapsed.length, 1);
  assert.equal(collapsed[0].id, "group-0");
  assert.deepEqual(collapsed[0].roots, groups[0].roots);
  assert.deepEqual(groups.map((group) => group.roots.length), [1, 1, 1]);
});

test("new tasks and project actions retain the active checkout when several related checkouts are open", () => {
  const entries = buildSidebarMemoryProjects({ groups, openPaths: [...memoryProject.paths].reverse(),
    workspaces: [], sessions, activePath: "/worktrees/music/review", projectMeta: {} });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].path, "/repos/music");
  assert.equal(entries[0].actionPath, "/worktrees/music/review");
  assert.equal(entries[0].groupId, "group-1");
  assert.deepEqual(entries[0].roots, groups[1].roots);
});

test("clearing unavailable metadata restores separate checkouts and preserves host display names", () => {
  const args = { openPaths: ["/worktrees/music/review", "/pool/music/slot-3"],
    workspaces: [], sessions, activePath: "/pool/music/slot-3", projectMeta: {} };
  assert.equal(buildSidebarMemoryProjects({ ...args, groups }).length, 1);
  const independent = buildSidebarMemoryProjects({ ...args, groups: [] });
  assert.equal(independent.length, 2);
  assert.deepEqual(independent.map((entry) => entry.name), ["Music", "Music"]);
  assert.deepEqual(independent.map((entry) => entry.sessions[0].projectPath), args.openPaths);
});

test("matching names and unverified multi-root groups do not merge sidebar tabs", () => {
  const unrelatedGroups = [{ ...groups[0], memoryProject: undefined,
    roots: groups.flatMap((group) => group.roots) }];
  const entries = buildSidebarMemoryProjects({ groups: unrelatedGroups,
    openPaths: ["/repos/music", "/pool/music/slot-3", "/repos/another-music"], workspaces: [], sessions,
    activePath: "/repos/music", projectMeta: {} });
  assert.equal(entries.length, 3);
  assert.deepEqual(entries.map((entry) => entry.sessions.length), [1, 1, 1]);
});

test("a reused slot belongs to its current repository while historical tasks keep their memory identity", () => {
  const slot = "/pool/music/slot-3";
  const nextMemory = { id: "other", name: "Other", primaryPath: "/repos/other", paths: ["/repos/other", slot] };
  const current = { ...groups[2], id: "other-slot", memoryProject: nextMemory };
  const currentGroups = [groups[0], current];
  assert.equal(memoryProjectForPath(currentGroups, slot)?.memoryProject?.id, "other");
  const retained = [
    { ...sessions[2], id: "old-task", memoryProjectId: "music" },
    { ...sessions[2], id: "new-task", memoryProjectId: "other" },
    { ...sessions[2], id: "legacy-task" },
  ];
  const entries = buildSidebarMemoryProjects({ groups: currentGroups,
    openPaths: ["/repos/music", slot], workspaces: [], sessions: retained,
    activePath: slot, projectMeta: {} });
  assert.deepEqual(entries.map((entry) => [entry.name, entry.active, entry.sessions.map((session) => session.id)]), [
    ["Music", false, ["old-task"]], ["Other", true, ["new-task", "legacy-task"]],
  ]);
  assert.equal(entries[1].actionPath, slot);
  assert.equal(entries[0].paths.includes(slot), false);
});

test("a shared project without its primary checkout edits only the registered worktree", () => {
  const entries = buildSidebarMemoryProjects({ groups: [groups[2]], openPaths: [groups[2].primaryPath],
    workspaces: [], sessions: [], activePath: groups[2].primaryPath, projectMeta: {} });
  assert.equal(entries[0].path, memoryProject.primaryPath);
  assert.equal(entries[0].actionPath, groups[2].primaryPath);
  assert.equal(entries[0].groupId, groups[2].id);
  assert.deepEqual(entries[0].roots, groups[2].roots);
});

test("a dispatched worktree stays visible while its shared project's primary checkout is archived", () => {
  const dispatched = { ...sessions[1], id: "dispatched-task", projectPath: memoryProject.paths[1],
    projectName: "Music", memoryProjectId: "music" };
  const entries = buildSidebarMemoryProjects({ groups, openPaths: [memoryProject.paths[1]],
    workspaces: [], sessions: [dispatched], activePath: memoryProject.paths[1],
    projectMeta: { [memoryProject.primaryPath]: { archived: true } } });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].meta.archived, false);
  assert.equal(entries[0].actionPath, memoryProject.paths[1]);
  assert.deepEqual(entries[0].sessions.map((session) => session.id), ["dispatched-task"]);
});

test("the archived checkout itself keeps hiding its own group", () => {
  const entries = buildSidebarMemoryProjects({ groups, openPaths: [memoryProject.primaryPath],
    workspaces: [], sessions: [], activePath: memoryProject.primaryPath,
    projectMeta: { [memoryProject.primaryPath]: { archived: true } } });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].actionPath, memoryProject.primaryPath);
  assert.equal(entries[0].meta.archived, true);
});

test("archiving the checkout a shared project currently represents hides the group", () => {
  const entries = buildSidebarMemoryProjects({ groups, openPaths: [memoryProject.paths[2]],
    workspaces: [], sessions: [], activePath: memoryProject.paths[2],
    projectMeta: { [memoryProject.paths[2]]: { archived: true } } });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].actionPath, memoryProject.paths[2]);
  assert.equal(entries[0].meta.archived, true);
});

test("an archived open checkout keeps the grouped row hidden after the workspace moves on", () => {
  const entries = buildSidebarMemoryProjects({ groups, openPaths: memoryProject.paths,
    workspaces: [], sessions: [], activePath: memoryProject.paths[0],
    projectMeta: { [memoryProject.paths[2]]: { archived: true } } });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].actionPath, memoryProject.paths[0]);
  assert.equal(entries[0].meta.archived, true,
    "archiving an open checkout must survive the active checkout changing");
});

test("a shared project keeps its host-verified name when a removed checkout's task carries a worktree name", () => {
  const shared = { id: "media", name: "MediaPlayer", primaryPath: "/repos/MediaPlayer",
    paths: ["/repos/MediaPlayer", "/worktrees/MediaPlayer/run"] };
  const sharedGroups = shared.paths.map((path, index) => ({ id: `media-group-${index}`,
    name: index ? "run" : "MediaPlayer", primaryPath: path,
    roots: [{ path, name: "checkout", position: 0 }], memoryProject: shared,
    pinned: false, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }));
  // The planning checkout was pruned, so no group resolves its path any more; the
  // task still remembers the shared memory identity and the name it ran under.
  const planned = { ...sessions[0], id: "planned-task", title: "kanpilot plan abc",
    projectPath: "/worktrees/MediaPlayer/plan", projectName: "plan", memoryProjectId: shared.id };
  const entries = buildSidebarMemoryProjects({ groups: sharedGroups, openPaths: [shared.primaryPath],
    workspaces: [], sessions: [planned], activePath: shared.primaryPath, projectMeta: {} });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].path, shared.primaryPath);
  assert.equal(entries[0].name, "MediaPlayer",
    "one removed checkout's stored project name must not rename the shared row");
  assert.deepEqual(entries[0].sessions.map((session) => session.id), ["planned-task"]);
});

test("only owned or deliberately opened projects survive in the default sidebar", () => {
  const retained = ["/old/release-verify-1", "/old/plan", "/old/run", "/another/run", "/manual/plan", "/new"];
  const legacy = retained.map((path) => ({ id: "legacy:" + path, legacy: true, primaryPath: path,
    name: path.split("/").at(-1), roots: [{ path, position: 0, name: path.split("/").at(-1) }] }));
  const history = { ...sessions[0], id: "past", projectPath: "/old/run" };
  const args = { groups: [...legacy.slice(0, -1), { ...legacy.at(-1), id: "new", legacy: false }],
    openPaths: retained, workspaces: [], sessions: [history], activePath: "/old/plan",
    projectMeta: { "/manual/plan": { explicitlyOpened: true } } };
  const rows = buildSidebarMemoryProjects(args);
  const visible = (options) => visibleSidebarProjects(rows, { showArchived: false, ...options }).map(row => row.path);
  assert.deepEqual(visible(), ["/manual/plan", "/new"]);
  assert.deepEqual(retainedSidebarPaths(retained, args.groups, args.projectMeta), visible());
  assert.deepEqual(visible({ showArchived: true }), ["/manual/plan", "/new"]);
  assert.deepEqual(visible({ displayedSessionId: history.id, displayedProjectPath: history.projectPath }),
    ["/old/run", "/manual/plan", "/new"]);
  const index = buildProjectIndex({ durableProjects: args.groups, recents: [], sessionProjects: [], projectMeta: {} });
  assert.deepEqual(relatedProjectSessions([history], index.find(project => project.path === "/old/run")), [history]);
});

test("an explicit folder group owns its secondary roots when Git metadata is unavailable", () => {
  const roots = ["/website", "/assets"].map((path, position) => ({ path, position, name: path.slice(1) }));
  const group = { id: "group", name: "Website design", primaryPath: roots[0].path, roots, legacy: false };
  const task = { ...sessions[0], projectPath: "/assets", projectName: "assets" };
  const rows = buildSidebarMemoryProjects({ groups: [group], openPaths: ["/assets", "/website"],
    activePath: "/assets", projectMeta: {}, workspaces: [], sessions: [task] });
  assert.deepEqual(rows.map(row => [row.name, row.path, row.actionPath, row.sessions.map(s => s.id)]),
    [["Website design", "/website", "/website", [task.id]]]);
  assert.equal(task.projectPath, "/assets");
});
