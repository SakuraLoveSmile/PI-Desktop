/**
 * Derivations for the Team workbench (SPEC §5). Pure: every rule here is
 * applied to a snapshot the Host already owns, so the panel, the rail and the
 * fidelity frames read the same way.
 */
import type { TeamMemberRecord, TeamSnapshot } from "@pi-desktop/shared";
import { formatElapsedClock } from "../features/chat/activity/subagent-row-presentation";
import {
  deriveTeamLeadVisualState,
  memberFocusTask,
  memberPhaseLabelKey,
  memberVisualPhase,
  orderTeamMembers,
  type TaskRow,
  type TeamMemberVisualPhase,
} from "./team-presentation";

export type TeamStatusState = "run" | "review" | "paused" | "done";
export type TeamStatusTone = "accent" | "warning" | "success";

export type TeamStatusLine = { state: TeamStatusState; tone: TeamStatusTone; labelKey: string; count: number };

/** §5.1: one status line, and the dot that colours it. */
export function teamStatusLine(snapshot: TeamSnapshot | null, reviewPending: boolean): TeamStatusLine {
  if (reviewPending) return { state: "review", tone: "accent", labelKey: "team.workbench.statusReview", count: 0 };
  if (snapshot?.paused) return { state: "paused", tone: "warning", labelKey: "team.pausedBadge", count: 0 };
  const completed = deriveTeamLeadVisualState(
    snapshot?.leadPhase ?? "idle", false, snapshot?.members ?? [],
    snapshot?.tasks.filter((task) => !task.deleted) ?? [], snapshot?.queuedMessageCount ?? 0,
  ).status === "completed";
  if (completed) return { state: "done", tone: "success", labelKey: "team.phase.completed", count: 0 };
  const count = (snapshot?.members ?? []).filter((member) => member.phase === "running").length;
  return count > 0
    ? { state: "run", tone: "accent", labelKey: "team.workbench.statusRunningWaiting", count }
    : { state: "run", tone: "accent", labelKey: "team.workbench.statusRunning", count: 0 };
}

export type TeamAttentionKind = "paused" | "stopping" | "stale" | "failed" | "memberFailed" | "overlap" | "soft";
export type TeamAttentionTone = "warning" | "error";

export type TeamAttentionItem = {
  id: string;
  kind: TeamAttentionKind;
  tone: TeamAttentionTone;
  /** Set when the item names a task, a member or an overlap pair. */
  task?: TaskRow;
  member?: TeamMemberRecord;
  overlap?: { refs: string; scope: string; taskId: string };
  hours?: number;
  extendHint?: boolean;
};

/** §5.2: the strip, in priority order, before the three-item cap applies. */
export function teamAttentionItems(
  snapshot: TeamSnapshot,
  rows: readonly TaskRow[],
  options: { refreshFailed: boolean },
): TeamAttentionItem[] {
  const items: TeamAttentionItem[] = [];
  const limits = snapshot.runLimits;
  if (snapshot.paused) {
    const hardHours = limits ? Math.round(limits.hardMs / 3_600_000) : undefined;
    const canResume = !limits || !limits.enabled || limits.elapsedMs < limits.hardMs;
    items.push({ id: "paused", kind: "paused", tone: "warning", hours: hardHours, extendHint: !canResume });
  } else if (limits && limits.hardReachedAt !== null) {
    items.push({ id: "stopping", kind: "stopping", tone: "warning" });
  }
  if (options.refreshFailed) items.push({ id: "stale", kind: "stale", tone: "warning" });
  for (const row of rows) {
    if (row.task.status === "failed") items.push({ id: `failed:${row.task.taskId}`, kind: "failed", tone: "error", task: row });
  }
  for (const member of snapshot.members) {
    if (member.phase === "failed") items.push({ id: `member:${member.memberSessionId}`, kind: "memberFailed", tone: "error", member });
  }
  const ordinalOf = new Map(rows.map((row) => [row.task.taskId, row.ordinal]));
  for (const overlap of snapshot.scopeOverlaps) {
    const pair = overlap.taskIds
      .map((taskId) => rows.find((row) => row.task.taskId === taskId))
      .filter((row): row is TaskRow => Boolean(row));
    if (!pair.some((row) => row.task.status !== "completed" && row.task.status !== "cancelled")) continue;
    const refs = pair.map((row) => `#${ordinalOf.get(row.task.taskId) ?? 0}`).join(" ");
    items.push({
      id: `overlap:${overlap.taskIds.join(":")}`, kind: "overlap", tone: "warning",
      overlap: { refs, scope: overlap.scope, taskId: pair[0].task.taskId },
    });
  }
  if (limits && limits.softMessageId !== null && limits.hardReachedAt === null) {
    items.push({ id: "soft", kind: "soft", tone: "warning" });
  }
  return items;
}

export const TEAM_ATTENTION_COLLAPSED = 3;

export type TeamProgressSeg = "completed" | "in_progress" | "paused" | "failed" | "waiting";
export const TEAM_PROGRESS_SEGMENTS: readonly TeamProgressSeg[] = ["completed", "in_progress", "paused", "failed", "waiting"];
export const TEAM_PROGRESS_LABEL_KEYS: Record<TeamProgressSeg, string> = {
  completed: "team.workbench.legendCompleted",
  in_progress: "team.workbench.legendInProgress",
  paused: "team.workbench.legendPaused",
  failed: "team.workbench.legendFailed",
  waiting: "team.workbench.legendWaiting",
};

/** §5.3: `waiting` folds blocked and pending together; cancelled stays outside the bar. */
export function teamProgressCounts(rows: readonly TaskRow[]): Record<TeamProgressSeg, number> {
  const counts: Record<TeamProgressSeg, number> = { completed: 0, in_progress: 0, paused: 0, failed: 0, waiting: 0 };
  for (const row of rows) {
    if (row.state === "cancelled") continue;
    if (row.state === "blocked" || row.state === "pending") counts.waiting += 1;
    else counts[row.state] += 1;
  }
  return counts;
}

export type MemberDetailLine = { text: string } | { key: string; params: Record<string, string | number> };

/** §5.5: one detail line per member, derived from the task it is focused on. */
export function memberDetailLine(member: TeamMemberRecord, rows: readonly TaskRow[]): MemberDetailLine {
  const visual = memberVisualPhase(member, false);
  const tasks = rows.map((row) => row.task);
  const focus = memberFocusTask(member, tasks);
  if (visual === "provisioning") return { text: member.description ?? "" };
  if (!focus) return { key: "team.workbench.awaitingDispatch", params: {} };
  const row = rows.find((candidate) => candidate.task.taskId === focus.taskId);
  const ordinal = row?.ordinal ?? 0;
  if (visual === "idle" && row?.state === "blocked") {
    const refs = focus.blockedBy
      .map((taskId) => rows.find((candidate) => candidate.task.taskId === taskId)?.ordinal)
      .filter((value): value is number => typeof value === "number")
      .sort((a, b) => a - b)
      .map((value) => `#${value}`)
      .join(" ");
    return { key: "team.workbench.waitingFor", params: { refs } };
  }
  if (visual === "idle" && focus.status === "completed") {
    return { key: "team.workbench.doneAwaiting", params: { number: ordinal } };
  }
  return { key: "team.workbench.taskRef", params: { number: ordinal, subject: focus.subject } };
}

/** §5.6 and §5.14: the phase word, and the clock only while the member runs. */
export function memberPhaseView(member: TeamMemberRecord, paused: boolean, now: number): {
  phase: TeamMemberVisualPhase; labelKey: string; clock?: string; tone: "primary" | "warning" | "error" | "secondary";
} {
  const phase = memberVisualPhase(member, paused);
  const tone = phase === "running" ? "primary" : phase === "paused" ? "warning" : phase === "failed" ? "error" : "secondary";
  const labelKey = memberPhaseLabelKey(member, paused);
  if (phase !== "running") return { phase, labelKey, tone };
  const updatedAt = Date.parse(member.updatedAt);
  const clock = Number.isFinite(updatedAt) ? formatElapsedClock((now - updatedAt) / 1000) : undefined;
  return { phase, labelKey, tone, clock };
}

export type TeamLeadRow = {
  state: "paused" | "completed" | "waiting" | "coordinating";
  detailKey: string;
  detailParams: Record<string, number>;
  phaseKey: string;
  tone: "warning" | "secondary";
};

/** §5.7: the lead row above the members. */
export function teamLeadRow(snapshot: TeamSnapshot | null): TeamLeadRow {
  const paused = snapshot?.paused ?? false;
  const running = (snapshot?.members ?? []).filter((member) => member.phase === "running").length;
  if (paused) return { state: "paused", detailKey: "team.pausedBadge", detailParams: {}, phaseKey: "team.pausedBadge", tone: "warning" };
  const settled = deriveTeamLeadVisualState(
    snapshot?.leadPhase ?? "idle", false, snapshot?.members ?? [],
    snapshot?.tasks.filter((task) => !task.deleted) ?? [], snapshot?.queuedMessageCount ?? 0,
  ).status === "completed";
  if (settled) return { state: "completed", detailKey: "team.workbench.leadSummarized", detailParams: {}, phaseKey: "team.phase.completed", tone: "secondary" };
  if (running > 0) return { state: "coordinating", detailKey: "team.workbench.leadWaitingFor", detailParams: { count: running }, phaseKey: "team.workbench.leadWaiting", tone: "secondary" };
  return { state: "waiting", detailKey: "team.workbench.leadCoordinating", detailParams: {}, phaseKey: "team.workbench.leadWaiting", tone: "secondary" };
}

export type TeamTaskGroupId = "attention" | "active" | "waiting" | "completed" | "cancelled";
export type TeamTaskGroup = { id: TeamTaskGroupId; labelKey: string; rows: TaskRow[]; open: boolean; collapsible: boolean };

/** §5.9: the five groups, in order, with which ones start open. */
export function teamTaskGroups(rows: readonly TaskRow[], paused: boolean): TeamTaskGroup[] {
  const byOrdinal = (list: TaskRow[]) => list.slice().sort((a, b) => a.ordinal - b.ordinal);
  const failed = byOrdinal(rows.filter((row) => row.task.status === "failed"));
  const active = byOrdinal(rows.filter((row) => row.state === "in_progress" || row.state === "paused"));
  const waiting = byOrdinal([...rows.filter((row) => row.state === "blocked"), ...rows.filter((row) => row.state === "pending")]);
  const completed = byOrdinal(rows.filter((row) => row.task.status === "completed"));
  const cancelled = byOrdinal(rows.filter((row) => row.task.status === "cancelled"));
  const onlySettled = rows.length > 0 && rows.every((row) => row.task.status === "completed" || row.task.status === "cancelled");
  const groups: TeamTaskGroup[] = [
    { id: "attention", labelKey: "team.workbench.groupAttention", rows: failed, open: true, collapsible: false },
    { id: "active", labelKey: paused ? "team.workbench.groupPaused" : "team.workbench.groupActive", rows: active, open: true, collapsible: false },
    { id: "waiting", labelKey: "team.workbench.groupWaiting", rows: waiting, open: true, collapsible: false },
    { id: "completed", labelKey: "team.workbench.groupCompleted", rows: completed, open: onlySettled, collapsible: true },
    { id: "cancelled", labelKey: "team.workbench.groupCancelled", rows: cancelled, open: false, collapsible: true },
  ];
  return groups.filter((group) => group.rows.length > 0);
}

/** §5.10: the search appears once more than eight tasks are still open. */
export function teamSearchVisible(rows: readonly TaskRow[]): boolean {
  return rows.filter((row) => row.task.status !== "completed" && row.task.status !== "cancelled").length > 8;
}

/** §5.10: a case-insensitive substring of the subject or `#n`. */
export function matchTeamTaskRows(rows: readonly TaskRow[], query: string): Set<string> {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return new Set();
  return new Set(rows
    .filter((row) => row.task.subject.toLocaleLowerCase().includes(needle) || `#${row.ordinal}`.includes(needle))
    .map((row) => row.task.taskId));
}

/** The visible phases a member row can show, in the order §5.4 puts them. */
export function orderedMembers(snapshot: TeamSnapshot): TeamMemberRecord[] {
  return orderTeamMembers(snapshot.members, snapshot.paused);
}
