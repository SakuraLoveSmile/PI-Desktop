import { useCallback } from "react";
import type { TeamLaunchReview, TeamSnapshot } from "@pi-desktop/shared";
import { TeamRailGroup, type TeamRailTaskTarget } from "../../../components/workpanel/team/TeamRailGroup";
import { teamRailOpenTab, teamRailTaskTab, teamRailTasksTab } from "../../../lib/team-rail";
import type { WorkPanelTab } from "../../../lib/work-panel-tabs";
import { useAppStore } from "../../../stores/app-store";
import { useSubagentClock } from "./use-subagent-clock";

/**
 * The rail's one 专家团 group, wired to the app (SPEC §4.7, B-08): the Host snapshot
 * and the pending launch review arrive from the rail, the clock ticks while a member
 * runs, and every entry opens a work-panel tab — the Team tab itself, or one task's.
 */
export function ActivityTeamTasksSection({ sessionId, teamSessionId, snapshot, review, error, onRetry, visible }: {
  sessionId: string;
  teamSessionId: string;
  snapshot: TeamSnapshot | null;
  review?: TeamLaunchReview;
  /** The snapshot could not be re-read; the group says so instead of looking empty. */
  error?: string | null;
  onRetry: () => void;
  visible: boolean;
}) {
  const open = useAppStore((state) => state.openWorkPanelTabForSession);
  const live = Boolean(snapshot && !snapshot.paused && snapshot.members.some((member) => member.phase === "running"));
  const now = useSubagentClock(visible && live);
  const openTab = useCallback((tab: WorkPanelTab) => open(sessionId, tab), [open, sessionId]);
  const openTask = useCallback((target: TeamRailTaskTarget) =>
    openTab(teamRailTaskTab(teamSessionId, target.taskId, target.subject)), [openTab, teamSessionId]);
  if (!snapshot && !review && !error) return null;
  return <TeamRailGroup snapshot={snapshot} review={review} now={now} error={error} onRetry={onRetry}
    onOpen={() => openTab(teamRailOpenTab(teamSessionId))}
    onViewAll={() => { openTab(teamRailTasksTab(teamSessionId)); revealTeamTasks(); }}
    onOpenTask={openTask} />;
}

/**
 * SPEC B-08: 查看全部 lands on the tasks section. The work panel owns that scroll and
 * the tab it just opened may only be in the tree from the next frame on, so the rail
 * asks once the heading is there and gives up after a few frames — a pending review, a
 * Team with no tasks, a closed panel or no document at all is a no-op, never an error.
 * The tab also carries that intent as its `board` target: `TeamWorkPanelSurface` opens
 * the workbench for it today, so the scroll above is what actually lands on 任务.
 */
export function revealTeamTasks(attempts = 0) {
  if (typeof document === "undefined") return;
  const heading = [...document.querySelectorAll<HTMLElement>('[data-testid="team-tasks-heading"]')]
    .find((node) => node.offsetParent !== null);
  if (heading) heading.scrollIntoView({ block: "start" });
  else if (attempts < 10 && typeof requestAnimationFrame === "function") requestAnimationFrame(() => revealTeamTasks(attempts + 1));
}
