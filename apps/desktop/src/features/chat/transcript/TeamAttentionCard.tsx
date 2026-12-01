import { useTranslation } from "react-i18next";
import { useTeamResume } from "../../../hooks/useTeamResume";
import type { TeamAttentionCardView } from "../../../hooks/useTeamAttentionLane";
import { teamWorkPanelTab } from "../../../lib/work-panel-tabs";
import { useAppStore } from "../../../stores/app-store";
import { IconCirclePause, IconUsers } from "../../../components/icons";
import { Button } from "../../../components/ui";
// The small primary button keeps its SPEC §3.1 box (B-02 surfaces and the strip share it).
import "../../../styles/team-workbench.css";
import "../../../styles/team-attention-card.css";

/**
 * The chat attention card (SPEC §3.6, §4.8): one tone tint, an 18px icon, a title,
 * a sub line clamped to two lines, and the one primary action for that card.
 */
export function TeamAttentionCard({ view, resuming, onResume, onOpenTeam }: {
  view: TeamAttentionCardView;
  /** True while the shared resume action is in flight (B-02). */
  resuming: boolean;
  onResume: () => void;
  onOpenTeam: () => void;
}) {
  const { t } = useTranslation();
  let title: string;
  let sub: string;
  if (view.kind === "review") {
    title = t("team.review.proposal", { count: view.memberCount });
    sub = t("team.review.proposalNote");
  } else {
    title = t("team.attention.paused");
    sub = [
      t("team.attention.pausedAtLimit", { hours: view.hours ?? 0 }),
      view.extendHint ? t("team.attention.extendToResume") : "",
    ].filter(Boolean).join(" · ");
  }
  return (
    <div className="team-attention-card" data-kind={view.kind}
      data-testid={view.kind === "review" ? "team-review-waiting-indicator" : "team-paused-card"}>
      <span className="team-attention-card-icon" aria-hidden>
        {view.kind === "review" ? <IconUsers size={18} /> : <IconCirclePause size={18} />}
      </span>
      <span className="team-attention-card-text">
        <span className="team-attention-card-title">{title}</span>
        <span className="team-attention-card-sub">{sub}</span>
      </span>
      {view.kind === "review" ? (
        <Button type="button" className="team-primary-sm" size="sm" variant="primary" onClick={onOpenTeam}>{t("team.review.openTeam")}</Button>
      ) : (
        <Button type="button" className="team-primary-sm" size="sm" variant="primary" disabled={resuming} onClick={onResume}>
          {resuming ? t("common.saving") : t("team.resumeButton")}
        </Button>
      )}
    </div>
  );
}

/**
 * The lane the transcript status slot mounts. It owns the resume action so the card
 * and the panel strip call the same one (B-02), and 审阅阵容 opens the team tab,
 * which shows the confirm view (§5.13). Renders nothing without a card.
 */
export function TeamAttentionLane({ sessionId, card }: {
  sessionId: string | undefined;
  card: TeamAttentionCardView | null;
}) {
  if (!card) return null;
  return <TeamAttentionLaneBody sessionId={sessionId} card={card} />;
}

function TeamAttentionLaneBody({ sessionId, card }: {
  sessionId: string | undefined;
  card: TeamAttentionCardView;
}) {
  const openWorkPanelTabForSession = useAppStore((state) => state.openWorkPanelTabForSession);
  const { resuming, resume } = useTeamResume(card.teamSessionId);
  return (
    <div className="team-attention-lane" data-testid="team-attention-lane">
      <TeamAttentionCard
        view={card}
        resuming={resuming}
        onResume={() => void resume()}
        onOpenTeam={() => {
          if (sessionId) openWorkPanelTabForSession(sessionId, teamWorkPanelTab(card.teamSessionId));
        }}
      />
    </div>
  );
}
