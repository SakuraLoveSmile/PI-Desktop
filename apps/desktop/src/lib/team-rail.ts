/**
 * Derivations for the activity rail's one 专家团 group (SPEC §4.7, §5.11, §5.12).
 *
 * Pure: the group component, its tests and the fidelity harness read the same
 * rules. Sorting reuses the overview list's priority table, and the line reuses
 * the panel's own "is this Team done" derivation, so the rail can never say a
 * different thing than the workbench.
 */
import type { TeamMemberRecord, TeamSnapshot } from "@pi-desktop/shared";
import { formatElapsedClock } from "../features/chat/activity/subagent-row-presentation";
import { teamWorkPanelTab, type WorkPanelTab } from "./work-panel-tabs";
import { memberVisualPhase, selectOverviewTaskRows, type TaskRow } from "./team-presentation";
import { orderedMembers, teamProgressCounts, teamStatusLine } from "./team-workbench";

/** §5.11: the rail shows the three tasks a reader should look at first. */
export const TEAM_RAIL_ROW_LIMIT = 3;

/** §5.11: failed, in progress, blocked, pending, completed, cancelled, then by number; the first three. */
export function teamRailRows(rows: readonly TaskRow[], limit = TEAM_RAIL_ROW_LIMIT): TaskRow[] {
  return selectOverviewTaskRows([...rows], limit);
}

/** §5.3: the heading's `completed/total`; cancelled stays out of the bar but inside both totals. */
export function teamRailCounts(rows: readonly TaskRow[]): { completed: number; total: number } {
  return { completed: teamProgressCounts(rows).completed, total: rows.length };
}

/**
 * The row's status word (§5.11), first match wins: a failure says 失败, an owned
 * task says whose it is — plus the owner's clock while that owner runs — and an
 * unowned one says 未分配.
 */
export type TeamRailRowStatus =
  | { kind: "failed" }
  | { kind: "unassigned" }
  | { kind: "owner"; name: string; clock?: string };

export function teamRailRowStatus(
  row: TaskRow,
  options: { members?: readonly TeamMemberRecord[]; now: number },
): TeamRailRowStatus {
  if (row.state === "failed") return { kind: "failed" };
  const owner = row.owner;
  if (!owner) return { kind: "unassigned" };
  const updatedAt = options.members?.find((member) => member.memberSessionId === owner.sessionId)?.updatedAt;
  const since = updatedAt === undefined ? Number.NaN : Date.parse(updatedAt);
  const clock = row.state === "in_progress" && memberVisualPhase(owner, owner.paused) === "running" && Number.isFinite(since)
    ? formatElapsedClock((options.now - since) / 1000)
    : undefined;
  return clock ? { kind: "owner", name: owner.displayName, clock } : { kind: "owner", name: owner.displayName };
}

/**
 * The one line beside the avatars (§5.12). `names` holds exactly the names the
 * case shows and `running` counts every running member, which is the number
 * `panel.activity.teamWorkingMore` phrases.
 */
export type TeamRailLine =
  | { case: "paused" }
  | { case: "completed"; count: number }
  | { case: "working"; names: string[]; running: number }
  | { case: "idle" };

export function teamRailLine(snapshot: TeamSnapshot | null): TeamRailLine {
  if (!snapshot) return { case: "idle" };
  const status = teamStatusLine(snapshot, false);
  if (status.state === "paused") return { case: "paused" };
  if (status.state === "done") return { case: "completed", count: snapshot.members.length };
  const running = orderedMembers(snapshot).filter((member) => memberVisualPhase(member, snapshot.paused) === "running");
  if (running.length === 0) return { case: "idle" };
  const names = running.map((member) => member.presentation?.displayName ?? member.name);
  return { case: "working", names: names.slice(0, 2), running: names.length };
}

/** §5.4 order, without the lead: the lead is a row of its own and never an avatar in the rail. */
export function teamRailAvatars(snapshot: TeamSnapshot | null): TeamMemberRecord[] {
  return snapshot ? orderedMembers(snapshot) : [];
}

/**
 * B-08: what each rail entry opens. 打开 and 审阅 open the Team tab itself — which is
 * the confirm view while a review waits — 查看全部 opens that same tab carrying the
 * tasks target (so no second tab is stacked and the workbench can land on 任务), and a
 * task row opens that task's tab.
 */
export function teamRailOpenTab(teamSessionId: string): WorkPanelTab {
  return teamWorkPanelTab(teamSessionId);
}

export function teamRailTasksTab(teamSessionId: string): WorkPanelTab {
  return teamWorkPanelTab(teamSessionId, { kind: "board" });
}

export function teamRailTaskTab(teamSessionId: string, taskId: string, subject?: string): WorkPanelTab {
  return teamWorkPanelTab(teamSessionId, { kind: "task", taskId }, subject);
}
