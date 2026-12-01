import { useTranslation } from "react-i18next";
import {
  IconCircleAlert,
  IconCirclePause,
  IconCircleX,
  IconChevronDown,
  IconChevronRight,
  IconTriangleAlert,
} from "../../icons";
import { Button } from "../../ui";
import { TEAM_ATTENTION_COLLAPSED, type TeamAttentionItem } from "../../../lib/team-workbench";
import type { MemberTaskTarget, TaskTarget } from "./team-workbench-callbacks";

/** §4.2 and §5.2: one strip, at most three items until it is expanded, toned by its first item. */
export function TeamAttentionStrip({ items, expanded, onToggleExpanded, resuming, onResume, onRetry, onOpenTask, onOpenMember }: {
  items: TeamAttentionItem[];
  expanded: boolean;
  onToggleExpanded: () => void;
  resuming: boolean;
  onResume: () => void;
  onRetry: () => void;
  onOpenTask: (target: TaskTarget) => void;
  onOpenMember: (target: MemberTaskTarget) => void;
}) {
  const { t } = useTranslation();
  const shown = expanded ? items : items.slice(0, TEAM_ATTENTION_COLLAPSED);
  const hidden = items.length - shown.length;
  return (
    <div className="team-wb-attention" data-testid="team-attention" data-tone={items[0]?.tone ?? "warning"}>
      {shown.map((item) => (
        <AttentionRow key={item.id} item={item} resuming={resuming} onResume={onResume} onRetry={onRetry}
          onOpenTask={onOpenTask} onOpenMember={onOpenMember} />
      ))}
      {items.length > TEAM_ATTENTION_COLLAPSED ? (
        <div className="team-wb-attention-item">
          <span className="team-wb-attention-text" />
          <button type="button" className="team-wb-text-action" data-testid="team-attention-more"
            aria-expanded={expanded} onClick={onToggleExpanded}>
            <span>{expanded ? t("team.attention.less") : t("team.attention.more", { count: hidden })}</span>
            {expanded ? <IconChevronDown size={12} aria-hidden /> : <IconChevronRight size={12} aria-hidden />}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function AttentionRow({ item, resuming, onResume, onRetry, onOpenTask, onOpenMember }: {
  item: TeamAttentionItem;
  resuming: boolean;
  onResume: () => void;
  onRetry: () => void;
  onOpenTask: (target: TaskTarget) => void;
  onOpenMember: (target: MemberTaskTarget) => void;
}) {
  const { t, i18n } = useTranslation();
  const roleName = item.member
    ? `${item.member.presentation ? t(`team.roles.${item.member.presentation.role}`) : t("team.roles.collaborator")} ${item.member.presentation?.displayName ?? item.member.name}`
    : "";
  const ink = item.tone === "error" ? "error" : "warning";
  const base = { className: "team-wb-attention-item", "data-testid": "team-attention-item", "data-kind": item.kind, "data-ink": ink };
  if (item.kind === "paused") {
    const sub = [t("team.attention.pausedAtLimit", { hours: item.hours ?? 0 }),
      item.extendHint ? t("team.attention.extendToResume") : ""].filter(Boolean).join(" · ");
    return (
      <div {...base}>
        <IconCirclePause size={16} aria-hidden />
        <span className="team-wb-attention-text">
          <span>{t("team.attention.paused")}</span>
          <span className="team-wb-attention-sub">{sub}</span>
        </span>
        <Button type="button" size="sm" variant="primary" className="team-primary-sm" disabled={resuming} onClick={onResume}>
          {resuming ? t("common.saving") : t("team.resumeButton")}
        </Button>
      </div>
    );
  }
  if (item.kind === "stopping") {
    return (
      <div {...base}>
        <IconCircleAlert size={16} aria-hidden />
        <span className="team-wb-attention-text team-wb-truncate" title={t("team.runLimitStopping")}>{t("team.runLimitStopping")}</span>
      </div>
    );
  }
  if (item.kind === "stale") {
    return (
      <div {...base}>
        <IconCircleAlert size={16} aria-hidden />
        <span className="team-wb-attention-text team-wb-truncate">{t("team.staleData")}</span>
        <button type="button" className="team-wb-text-action" onClick={onRetry}>{t("team.retry")}</button>
      </div>
    );
  }
  if (item.kind === "failed" && item.task) {
    const target = { taskId: item.task.task.taskId, subject: item.task.task.subject };
    return (
      <div {...base}>
        <IconCircleX size={16} aria-hidden />
        <span className="team-wb-attention-text team-wb-truncate">
          <span className="team-wb-error-ink">{t("team.taskStatus.failed")}</span>{" "}
          {t("team.workbench.taskRef", { number: item.task.ordinal, subject: item.task.task.subject })}
        </span>
        <button type="button" className="team-wb-text-action" onClick={() => onOpenTask(target)}>{t("team.attention.view")}</button>
      </div>
    );
  }
  if (item.kind === "memberFailed" && item.member) {
    return (
      <div {...base}>
        <IconCircleX size={16} aria-hidden />
        <span className="team-wb-attention-text team-wb-truncate">
          <span className="team-wb-error-ink">{t("team.taskStatus.failed")}</span> {roleName}
        </span>
        <button type="button" className="team-wb-text-action"
          onClick={() => onOpenMember({ memberSessionId: item.member!.memberSessionId, label: roleName })}>
          {t("team.attention.view")}
        </button>
      </div>
    );
  }
  if (item.kind === "overlap" && item.overlap) {
    return (
      <div {...base}>
        <IconTriangleAlert size={16} aria-hidden />
        <span className="team-wb-attention-text team-wb-truncate"
          title={t("team.overlapTask", { tasks: item.overlap.refs, scope: item.overlap.scope })}>
          {t("team.attention.overlap", { refs: item.overlap.refs })}
        </span>
        <button type="button" className="team-wb-text-action"
          onClick={() => onOpenTask({ taskId: item.overlap!.taskId })}>{t("team.attention.view")}</button>
      </div>
    );
  }
  return (
    <div {...base}>
      <IconTriangleAlert size={16} aria-hidden />
      <span className="team-wb-attention-text team-wb-truncate" title={t("team.runLimitSoft")}>{t("team.runLimitSoft")}</span>
    </div>
  );
}
