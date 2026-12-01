import { useTranslation } from "react-i18next";
import type { TeamContextKind } from "@pi-desktop/shared";
import type { MemberView, TeamMemberVisualPhase } from "../../../lib/team-presentation";
import { IconExternal } from "../../icons";
import { TooltipButton } from "../../ui";
import { MemberIdentity } from "./MemberIdentity";
// The header owns its own skin so a surface that renders it alone (the fidelity
// frames) gets the two-row layout the member tab ships.
import "../../../styles/team-work-tab.css";
import { TeamStatusGlyph, glyphStateForMemberPhase } from "./TeamStatusGlyph";

export type TeamMemberTabHeaderProps = {
  identity?: MemberView;
  /** The model name the composer shows for this member; the container resolves it (FD24). */
  modelLabel?: string;
  /** The provider behind that model, which is the meta line's tooltip and never inline. */
  providerName?: string;
  contextKind?: TeamContextKind;
  /** The member's visible phase; absent until the member reaches the snapshot. */
  phase?: TeamMemberVisualPhase;
  /** The task the member is focused on, as the title action. */
  focusSubject?: string;
  onOpenTask?: () => void;
  onSelectSession?: () => void;
};

/**
 * The member tab header (SPEC §4.9, FD24): identity, the model · context meta line, and the
 * phase word behind the one shared glyph. The identity and status keep their order and
 * styles; only the meta line is new.
 */
export function TeamMemberTabHeader({
  identity, modelLabel, providerName, contextKind, phase, focusSubject, onOpenTask, onSelectSession,
}: TeamMemberTabHeaderProps) {
  const { t } = useTranslation();
  const meta = modelLabel && contextKind
    ? t("team.memberTab.meta", { model: modelLabel, context: t(`team.context.${contextKind}`) })
    : undefined;
  return (
    <header className="team-work-tab-header team-work-tab-header-meta">
      <div className="team-work-tab-row">
        <span className="team-work-tab-identity">{identity ? <MemberIdentity member={identity} avatarSize={16} /> : t("team.memberDetail")}</span>
        {meta ? <span className="team-work-tab-meta" data-testid="team-member-tab-meta" title={providerName}>{meta}</span> : null}
        {phase ? (
          <span className="team-work-tab-status" data-phase={phase}>
            <TeamStatusGlyph state={glyphStateForMemberPhase(phase)} decorative />
            <span>{t(phase === "paused" ? "team.pausedBadge" : `team.phase.${phase}`)}</span>
          </span>
        ) : null}
      </div>
      <div className="team-work-tab-row">
        <span className="team-work-tab-connector" aria-hidden="true" />
        <h2 className="team-work-tab-title">{focusSubject ? (
          <TooltipButton className="team-work-tab-task-link" tooltip={focusSubject} ariaLabel={focusSubject}
            onClick={onOpenTask}>{focusSubject}</TooltipButton>
        ) : t("team.noCurrentTask")}</h2>
        <div className="team-work-tab-actions">
          <TooltipButton className="team-work-tab-action" tooltip={t("team.openInMain")} ariaLabel={t("team.openInMain")}
            disabled={!onSelectSession} onClick={onSelectSession}><IconExternal size={16} aria-hidden /></TooltipButton>
        </div>
      </div>
    </header>
  );
}
