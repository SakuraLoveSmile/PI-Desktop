import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import type { PlanProposal } from "@pi-desktop/shared";
import { useGoalActivity } from "../../../hooks/useGoalActivity";
import { Button } from "../../../components/ui";
import { IconCheck, IconChevronDown, IconFlag } from "../../../components/icons";
import { usePendingTeamExecutionReview } from "../../../hooks/useTeamExecutionReview";
import { useAppStore } from "../../../stores/app-store";
import {
  shouldShowGoalProgressBar,
  resolveGoalCapsuleState,
} from "../../../lib/goal-progress-presentation";

const sessionCollapsePreferences = new Map<string, boolean>();

export type GoalProgressBarProps = {
  sessionId: string;
  proposal: PlanProposal;
};

export function GoalProgressBar({ sessionId, proposal }: GoalProgressBarProps) {
  const { t } = useTranslation();
  const listId = useId();
  const currentExecution = useAppStore((state) => state.planCheckpoints[sessionId]);
  const isCurrentExecution = proposal.sessionId === sessionId &&
    currentExecution?.id === proposal.id && currentExecution.executionId === proposal.executionId &&
    currentExecution.executionState === "running" && proposal.executionState === "running";
  const pendingTeamReview = usePendingTeamExecutionReview(sessionId, isCurrentExecution);
  const [expanded, setExpanded] = useState<boolean>(() => {
    return sessionCollapsePreferences.get(sessionId) ?? true;
  });
  const { progress, loading, error, reportReady } = useGoalActivity(sessionId, proposal.executionId);

  useEffect(() => {
    setExpanded(sessionCollapsePreferences.get(sessionId) ?? true);
  }, [sessionId]);

  const toggleExpanded = () => {
    setExpanded((prev) => {
      const next = !prev;
      sessionCollapsePreferences.set(sessionId, next);
      return next;
    });
  };

  if (!shouldShowGoalProgressBar({ proposal, reportReady })) {
    return null;
  }

  const executionBadgeText =
    proposal.executionState === "queued"
      ? t("chat.scheduleExecutionState.queued", "排队中")
      : proposal.executionState === "interrupted"
      ? t("chat.scheduleExecutionState.interrupted", "已中断")
      : proposal.executionState === "completed"
      ? t("chat.scheduleExecutionState.completed", "已完成")
      : t("chat.scheduleExecutionState.running", "执行中");

  const capsuleState = resolveGoalCapsuleState({
    loading,
    error,
    progress,
    labels: {
      initializing: t("goal.progressInitializing", "加载进度..."),
      running: executionBadgeText,
      failed: t("goal.progressFailed", "进度读取失败"),
    },
  });
  const stateBadgeText = capsuleState.kind === "error"
    ? capsuleState.message
    : pendingTeamReview
    ? t("team.review.status.pending")
    : capsuleState.kind === "progress"
    ? executionBadgeText
    : capsuleState.message;
  const items = progress?.items ?? [];

  const interrupted = proposal.executionState === "interrupted";
  const current = capsuleState.kind === "progress" && !pendingTeamReview && (interrupted || proposal.executionState === "running")
    ? items.find((item) => item.status === "in_progress")
    : undefined;
  const showCount = capsuleState.kind === "progress" && !pendingTeamReview;
  const statusLabel = showCount
    ? `${t("goal.progressLabel")} ${capsuleState.completedCount}/${capsuleState.totalCount} · ${stateBadgeText}`
    : stateBadgeText;

  return (
    <div className="goal-progress-stack" data-testid="goal-progress-bar">
      <div className="goal-progress-bar" data-interrupted={interrupted || undefined}>
        <Button type="button" variant="ghost" className="goal-progress-bar-header goal-progress-toggle-btn"
          onClick={toggleExpanded} aria-expanded={expanded} aria-controls={expanded ? listId : undefined}
          aria-label={`${proposal.title} · ${statusLabel}${!expanded && current ? ` · ${current.label}` : ""} · ${expanded ? t("chat.subagentTaskCollapse") : t("chat.subagentTaskExpand")}`}>
          <span className="goal-progress-scope"><IconFlag size={12} aria-hidden />{t("goal.progressLabel")}</span>
          <span className="goal-progress-capsule">
            {showCount ? <>
              <span className="goal-progress-meter" aria-hidden="true">
                {Array.from({ length: Math.min(capsuleState.totalCount, 8) }, (_, index) => (
                  <span key={index} data-filled={index < Math.round(capsuleState.ratio * Math.min(capsuleState.totalCount, 8)) || undefined} />
                ))}
              </span>
              <span className="goal-progress-capsule-text"><b className="goal-progress-completed-num">{capsuleState.completedCount}</b><span className="goal-progress-divider">/</span>{capsuleState.totalCount}</span>
            </> : !pendingTeamReview && capsuleState.kind !== "error" ? <span className="goal-progress-indeterminate" aria-hidden /> : null}
            <IconChevronDown size={13} aria-hidden />
          </span>
          <span className="goal-progress-bar-title">{proposal.title}</span>
          <span className={`goal-progress-summary${expanded && current ? " sr-only" : ""}`}>
            <span className="goal-progress-badge" role="status" aria-live="polite" aria-atomic="true"
              aria-label={statusLabel} data-state={capsuleState.kind === "error" ? "failed" : proposal.executionState}>{stateBadgeText}</span>
            {!expanded && current && <span>{current.label}</span>}
          </span>
        </Button>
        {expanded && <div id={listId} className="goal-progress-expanded-content">
          {capsuleState.kind === "progress" ? (
            <ol className="goal-progress-items-container" role="list" aria-label={t("goal.progressListLabel")}>
              {items.map((item) => (
                <li key={item.id} className="goal-progress-item-entry" role="listitem" data-status={item.status}
                  aria-current={current?.id === item.id ? "step" : undefined}>
                  <span className="goal-progress-item-dot" aria-hidden>{item.status === "completed" && <IconCheck size={12} />}</span>
                  <span className="goal-progress-item-label">{item.label}</span>
                  <span className={`goal-progress-item-status${item.status === "pending" || item.status === "completed" ? " sr-only" : ""}`}>
                    {item.status === "in_progress" && interrupted ? executionBadgeText : t(`goal.blocked.progress.${item.status}`)}
                  </span>
                </li>
              ))}
            </ol>
          ) : capsuleState.kind === "indeterminate" ? <p className="goal-progress-empty-state">{t("goal.progressNotReported")}</p> : null}
        </div>}
      </div>
    </div>
  );
}
