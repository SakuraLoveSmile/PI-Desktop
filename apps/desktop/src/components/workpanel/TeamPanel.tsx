import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useTeamSnapshot } from "../../hooks/useTeamSnapshot";
import { useTeamResume } from "../../hooks/useTeamResume";
import { executionTeamId, userTeamLaunchReview } from "../../hooks/useTeamExecutionReview";
import { useAppStore } from "../../stores/app-store";
import { localizedTeamSnapshotError } from "../../lib/team-presentation";
import { useSubagentClock } from "../../features/chat/activity/use-subagent-clock";
import { IconCircleAlert, IconRefresh } from "../icons";
import { Button } from "../ui";
import { TeamLaunchReviewPanel } from "./TeamLaunchReviewPanel";
import { TeamWorkbench } from "./team/TeamWorkbench";
import "../../styles/team-panel.css";

export type TeamPanelProps = {
  teamSessionId: string;
  /** Opens a member session in the main window (W-MEM-OPEN). */
  onSelectSession?: (sessionId: string) => void;
  /** Opens the member tab beside the panel. */
  onOpenMember?: (memberSessionId: string, label?: string) => void;
  onOpenPanorama: () => void;
  onOpenTask: (taskId: string, subject: string) => void;
};

/**
 * The Team tab: the workbench while the Team runs, and the confirm view while a
 * launch review waits for the person. Data, resume and tab navigation live here;
 * the surfaces below are presentational.
 */
export function TeamPanel({ teamSessionId, onSelectSession, onOpenMember, onOpenPanorama, onOpenTask }: TeamPanelProps) {
  const { t } = useTranslation();
  const { snapshot, loading, error: snapshotError, refresh, lastSuccessAt } = useTeamSnapshot(teamSessionId);
  // B-02: the strip's resume is the chat card's resume.
  const { resuming, resume } = useTeamResume(teamSessionId);
  const executionTeam = useAppStore((state) => executionTeamId(
    state.sessions.find((session) => session.id === teamSessionId), state.planCheckpoints[teamSessionId],
  ));
  const leadMode = useAppStore((state) =>
    state.sessions.find((session) => session.id === teamSessionId)?.mode);
  const review = leadMode === "plan" && !executionTeam ? undefined : userTeamLaunchReview(snapshot?.review);
  const error = snapshotError ? localizedTeamSnapshotError(snapshotError, t) : snapshotError;
  const live = Boolean(snapshot && !snapshot.paused &&
    (snapshot.leadPhase === "running" || snapshot.members.some((member) => member.phase === "running")));
  const now = useSubagentClock(live);
  const loadData = useCallback(() => refresh(), [refresh]);

  if (snapshot && snapshot.teamSessionId !== teamSessionId) {
    return (
      <div className="team-panel">
        <div className="team-loading-state">
          <IconRefresh className="animate-spin" size={20} />
          <span>{t("common.loading")}</span>
        </div>
      </div>
    );
  }
  if (loading && !snapshot) {
    return (
      <div className="team-panel">
        <div className="team-loading-state">
          <IconRefresh className="animate-spin" size={20} />
          <span>{t("common.loading")}</span>
        </div>
      </div>
    );
  }
  if (error && !snapshot) {
    return (
      <div className="team-panel">
        <div className="team-error-state">
          <IconCircleAlert size={24} />
          <span>{error}</span>
          <Button type="button" size="sm" onClick={() => void loadData()}>
            {t("team.retry")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="team-panel team-workbench-panel" data-testid="team-panel"
      data-view={review ? "review" : "workbench"} data-last-success-at={lastSuccessAt ?? undefined}>
      {review ? (
        <TeamLaunchReviewPanel
          key={`${teamSessionId}:${review.reviewId}`}
          teamSessionId={teamSessionId}
          review={review}
          decision={snapshot?.decision}
          onReviewChanged={() => void loadData()}
          onOpenPanorama={onOpenPanorama}
          onRefresh={() => void loadData()}
        />
      ) : snapshot ? (
        <TeamWorkbench
          snapshot={snapshot}
          now={now}
          refreshFailed={Boolean(snapshotError)}
          resuming={resuming}
          leadDecision={snapshot.decision}
          onResume={() => void resume()}
          onRefresh={() => void loadData()}
          onOpenPanorama={onOpenPanorama}
          onOpenTask={({ taskId, subject }) => onOpenTask(taskId, subject ?? "")}
          onOpenMember={({ memberSessionId, label }) => onOpenMember?.(memberSessionId, label)}
          onOpenMemberInMain={(memberSessionId) => onSelectSession?.(memberSessionId)}
        />
      ) : null}
    </div>
  );
}
