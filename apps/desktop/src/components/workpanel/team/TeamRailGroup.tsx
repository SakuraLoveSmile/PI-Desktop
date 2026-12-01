import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { TeamLaunchReview, TeamSnapshot } from "@pi-desktop/shared";
import { IconChevronRight, IconUsers } from "../../icons";
import { Button } from "../../ui";
import { ActivitySectionGrip } from "../../../features/chat/activity/ActivitySectionGrip";
import { buildTeamTaskRows, memberVisualPhase, type TaskRow } from "../../../lib/team-presentation";
import {
  TEAM_PROGRESS_LABEL_KEYS,
  TEAM_PROGRESS_SEGMENTS,
  teamProgressCounts,
} from "../../../lib/team-workbench";
import {
  teamRailAvatars,
  teamRailCounts,
  teamRailLine,
  teamRailRowStatus,
  teamRailRows,
} from "../../../lib/team-rail";
import { PixelAvatar } from "./PixelAvatar";
import { TeamStatusGlyph } from "./TeamStatusGlyph";

export type TeamRailTaskTarget = { taskId: string; subject: string };

/**
 * §4.7: the activity rail's one 专家团 group. Presentational on purpose — the
 * section passes the Host snapshot, the pending review and the callbacks in, so
 * the rail, the tests and the fidelity frames draw the same tree.
 *
 * While a launch review waits, the group is the review row alone (§4.7 A-REVIEW):
 * no count, no bar, no avatars, no task rows.
 */
export function TeamRailGroup({ snapshot, review, now, error, onRetry, onOpen, onViewAll, onOpenTask }: {
  snapshot: TeamSnapshot | null;
  review?: TeamLaunchReview;
  /** The frozen clock the owner clocks read (§5.11, §5.14). */
  now: number;
  /** The Team snapshot could not be re-read: the group says so instead of looking empty. */
  error?: string | null;
  onRetry?: () => void;
  /** 打开, and 审阅 while a review waits: both open the Team tab, which picks its own view. */
  onOpen: () => void;
  /** 查看全部: the Team tab, scrolled to the tasks. */
  onViewAll: () => void;
  onOpenTask: (target: TeamRailTaskTarget) => void;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const rows = useMemo(
    () => snapshot ? buildTeamTaskRows(snapshot.tasks, snapshot.members, snapshot.readiness, snapshot.paused) : [],
    [snapshot],
  );
  const counts = teamRailCounts(rows);
  const top = teamRailRows(rows);
  const separator = t("panel.activity.teamNameSeparator");
  const line = teamRailLine(snapshot);
  const lineText = line.case === "paused" ? t("panel.activity.teamPaused")
    : line.case === "completed" ? t("panel.activity.teamDone", { count: line.count })
    : line.case === "idle" ? t("panel.activity.teamIdle")
    : line.running > 2
      ? t("panel.activity.teamWorkingMore", { names: line.names.join(separator), more: line.running })
      : t("panel.activity.teamWorking", { names: line.names.join(separator) });
  const statusText = (row: TaskRow) => {
    const status = teamRailRowStatus(row, { members: snapshot?.members, now });
    if (status.kind === "failed") return { text: t("team.taskStatus.failed"), failed: true };
    if (status.kind === "unassigned") return { text: t("team.unassigned"), failed: false };
    return { text: status.clock ? `${status.name} · ${status.clock}` : status.name, failed: false };
  };
  return (
    <section className="session-activity-group" data-activity-group="teamTasks" data-variant="section" aria-labelledby={titleId}>
      <div className="session-activity-heading">
        <span className="session-activity-team-title" id={titleId}>{t("team.title")}</span>
        {review ? null : <span className="session-activity-team-count">{counts.completed}/{counts.total}</span>}
        <button type="button" className="session-activity-team-action"
          data-testid={review ? "activity-team-review" : "activity-team-open"} onClick={onOpen}>
          {review ? t("panel.activity.teamReview") : t("panel.activity.teamOpen")}
          <IconChevronRight size={14} aria-hidden />
        </button>
        <ActivitySectionGrip />
      </div>
      <div className="session-activity-group-body">
        {review ? (
          <div className="session-activity-team-review" data-testid="activity-team-review-row">
            <IconUsers size={16} aria-hidden />
            <span className="session-activity-team-review-text">
              {t("panel.activity.teamReviewPending", { count: review.members.length })}
            </span>
          </div>
        ) : <>
          {error ? <div role="alert" className="session-activity-error">
            <p>{t("team.staleData")}: {error}</p>
            {onRetry ? <Button variant="ghost" size="sm" onClick={onRetry}>{t("panel.activity.retry")}</Button> : null}
          </div> : null}
          {rows.length > 0 ? <TeamRailProgress rows={rows} /> : null}
          {snapshot ? <div className="session-activity-team-avatars" data-testid="activity-team-avatars">
            {teamRailAvatars(snapshot).map((member) => (
              <span className="session-activity-team-avatar" key={member.memberSessionId}
                data-phase={memberVisualPhase(member, snapshot.paused)}>
                <PixelAvatar seed={member.memberSessionId} size={16} />
                <i className="session-activity-team-avatar-dot" aria-hidden />
              </span>
            ))}
            <span className="session-activity-team-line" data-testid="activity-team-summary">{lineText}</span>
          </div> : null}
          <div className="session-activity-team-rows">
            {top.map((row) => {
              const status = statusText(row);
              return (
                <div className="session-activity-row-shell" key={row.task.taskId}>
                  <button type="button" className="session-activity-row session-activity-team-row"
                    data-testid="activity-team-task-row" data-task={row.task.taskId} data-state={row.state}
                    title={row.task.subject} onClick={() => onOpenTask({ taskId: row.task.taskId, subject: row.task.subject })}>
                    <TeamStatusGlyph state={row.state} decorative />
                    <span className="session-activity-label">
                      {t("team.workbench.taskRef", { number: row.ordinal, subject: row.task.subject })}
                    </span>
                    <span className="session-activity-team-row-status" data-tone={status.failed ? "error" : undefined}>{status.text}</span>
                  </button>
                </div>
              );
            })}
          </div>
          {counts.total > 0 ? <button type="button" className="session-activity-team-view-all"
            data-testid="activity-team-view-all" onClick={onViewAll}>
            {t("panel.activity.teamViewAll", { count: counts.total })}
            <IconChevronRight size={14} aria-hidden />
          </button> : null}
        </>}
      </div>
    </section>
  );
}

/** §4.3 shapes: the segment bar in §3.2 order, then the same legend copy the panel uses. */
function TeamRailProgress({ rows }: { rows: readonly TaskRow[] }) {
  const { t } = useTranslation();
  const counts = teamProgressCounts(rows);
  const segments = TEAM_PROGRESS_SEGMENTS.filter((segment) => counts[segment] > 0);
  return (
    <>
      <div className="session-activity-team-bar" data-testid="activity-team-progress">
        {segments.map((segment) => (
          <i key={segment} className={`session-activity-team-segment-${segment}`} style={{ flexGrow: counts[segment] }} />
        ))}
      </div>
      <div className="session-activity-team-legend">
        {segments.map((segment) => (
          <span key={segment}>
            <i className={`session-activity-team-swatch session-activity-team-segment-${segment}`} aria-hidden />
            {t(TEAM_PROGRESS_LABEL_KEYS[segment], { count: counts[segment] })}
          </span>
        ))}
      </div>
    </>
  );
}
