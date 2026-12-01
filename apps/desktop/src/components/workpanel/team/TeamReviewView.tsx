/**
 * The confirm-the-team view (SPEC §4.6 and §3.4): the shared header, the accent
 * proposal strip, the lead's reason, one row per proposed expert with its route
 * chip and popover, and the sticky footer. Presentational on purpose — the panel
 * owns the Host calls, so the fidelity harness renders this component straight
 * from the design fixture.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { SessionThinkingLevel, TeamLaunchReviewMember } from "@pi-desktop/shared";
import { isSessionThinkingLevel } from "@pi-desktop/shared";
import { AnchoredMenu } from "../../settings/AnchoredMenu";
import { IconChevronDown, IconUsers } from "../../icons";
import { Button, Select } from "../../ui";
import { teamStatusLine } from "../../../lib/team-workbench";
import { PixelAvatar } from "./PixelAvatar";
import { TeamWorkbenchHeader } from "./TeamWorkbenchHeader";
import "../../../styles/team-workbench.css";
import "../../../styles/team-launch-review.css";

/** §5.1: the review line the shared header shows while a proposal waits. */
const REVIEW_STATUS = teamStatusLine(null, true);

/** The provider catalog as this view needs it: names for the selects, nothing Host-shaped. */
export type TeamReviewProviderOption = { id: string; label: string; models: { id: string; label: string }[] };

export type TeamReviewViewProps = {
  members: readonly TeamLaunchReviewMember[];
  /** `review.status === "pending"`: the strip and the footer exist only then (§4.6). */
  pending: boolean;
  reason: string | null;
  /** Review-level lines under the strip: a revision conflict or a coordination failure (FD18). */
  errors: readonly string[];
  /** The route error of the expert being edited; it renders inside that chip's popover (FD18). */
  routeError: { name: string; message: string } | null;
  saving: boolean;
  confirming: boolean;
  cancelling: boolean;
  /** True while a revision conflict waits for the refreshed strategy: every control refuses input. */
  blocked: boolean;
  providers: readonly TeamReviewProviderOption[];
  thinkingLevelsFor: (selection: TeamLaunchReviewMember["selection"]) => readonly SessionThinkingLevel[];
  /** FD13: the display name the Composer shows for this route's model. */
  modelLabel: (providerId: string, modelId: string) => string;
  onSelect: (name: string, updates: Partial<TeamLaunchReviewMember["selection"]>) => void;
  onConfirm: () => void;
  onCancel: () => void;
  onOpenPanorama: () => void;
  onRefresh: () => void;
};

export function TeamReviewView({
  members, pending, reason, errors, routeError, saving, confirming, cancelling, blocked,
  providers, thinkingLevelsFor, modelLabel, onSelect, onConfirm, onCancel, onOpenPanorama, onRefresh,
}: TeamReviewViewProps) {
  const { t } = useTranslation();
  const [openMember, setOpenMember] = useState<string | null>(null);
  const locked = !pending || saving || confirming || cancelling || blocked;
  return (
    <div className="team-rv" data-testid="team-launch-review">
      <TeamWorkbenchHeader status={REVIEW_STATUS} onOpenPanorama={onOpenPanorama} onRefresh={onRefresh} />
      {pending ? (
        <div className="team-rv-strip" data-testid="team-review-strip">
          <IconUsers size={16} aria-hidden />
          <span className="team-rv-strip-text">
            <span>{t("team.review.proposal", { count: members.length })}</span>
            <span className="team-rv-strip-note">{t("team.review.proposalNote")}</span>
          </span>
        </div>
      ) : null}
      {errors.map((line, index) => (
        <p className="team-rv-error" role="alert" key={`${index}:${line}`}>{line}</p>
      ))}
      {saving ? <p className="team-rv-saving">{t("team.review.saving")}</p> : null}
      {reason ? (
        <div className="team-rv-reason" data-testid="team-review-reason">
          <p className="team-rv-quote">{`“${reason}”`}</p>
          <p className="team-rv-caption">{t("team.review.reasonCaption")}</p>
        </div>
      ) : null}
      <div className="team-wb-section">
        <span>{t("team.review.proposedExperts")}</span>
        <span className="team-wb-count">{members.length}</span>
      </div>
      {members.map((member) => (
        <TeamReviewExpertRow key={member.name} member={member} providers={providers}
          modelLabel={modelLabel} thinkingLevelsFor={thinkingLevelsFor}
          routeError={routeError?.name === member.name ? routeError : null}
          locked={locked} open={openMember === member.name}
          onToggle={() => setOpenMember((current) => (current === member.name ? null : member.name))}
          onClose={() => setOpenMember(null)} onSelect={onSelect} />
      ))}
      {pending ? (
        <footer className="team-rv-foot">
          <button type="button" className="team-rv-text-action" data-testid="team-launch-review-cancel-btn"
            disabled={locked} onClick={onCancel}>
            {cancelling ? t("team.review.cancelling") : t("team.review.cancel")}
          </button>
          <Button type="button" size="sm" variant="primary" className="team-primary-sm" data-testid="team-launch-review-confirm-btn"
            disabled={locked} onClick={onConfirm}>
            {confirming ? t("team.review.confirming") : t("team.review.confirmCount", { count: members.length })}
          </Button>
        </footer>
      ) : null}
    </div>
  );
}

/** §4.6 R-ROW: avatar, role and name with the new/reused tag, the duty, and the chip at the row end. */
function TeamReviewExpertRow({ member, providers, modelLabel, thinkingLevelsFor, routeError, locked, open, onToggle, onClose, onSelect }: {
  member: TeamLaunchReviewMember;
  providers: readonly TeamReviewProviderOption[];
  modelLabel: (providerId: string, modelId: string) => string;
  thinkingLevelsFor: (selection: TeamLaunchReviewMember["selection"]) => readonly SessionThinkingLevel[];
  routeError: { name: string; message: string } | null;
  locked: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onSelect: (name: string, updates: Partial<TeamLaunchReviewMember["selection"]>) => void;
}) {
  const { t } = useTranslation();
  const role = member.presentation ? t(`team.roles.${member.presentation.role}`) : "";
  const displayName = member.presentation?.displayName ?? member.name;
  const identity = [role, displayName].filter(Boolean).join(" ");
  const provider = providers.find((candidate) => candidate.id === member.selection.providerId);
  const models = provider?.models ?? [];
  const thinkingLabel = member.selection.thinkingLevel === "omit"
    ? t("extensions.subagents.thinkingOmit")
    : t(`team.review.thinkingLevel.${member.selection.thinkingLevel}`);
  /* §4.6 R-CHIP with FD13: the translated line `{{model}} · {{thinking}}` keeps its
     copy, but the model half is its own truncating box and therefore split out. */
  const modelText = modelLabel(member.selection.providerId, member.selection.modelId);
  const chipText = t("team.review.routeChip", { model: modelText, thinking: thinkingLabel });
  const chipSplit = modelText ? chipText.indexOf(modelText) : -1;
  const chipModel = chipSplit < 0 ? chipText : chipText.slice(0, chipSplit + modelText.length);
  const chipRest = chipSplit < 0 ? "" : chipText.slice(chipSplit + modelText.length);
  const thinkingLevels = thinkingLevelsFor(member.selection);
  return (
    <div className="team-rv-row" data-testid="team-review-expert" data-member={member.name}>
      <PixelAvatar seed={member.memberSessionId ?? member.name} size={20} />
      <span className="team-rv-expert">
        <span className="team-rv-expert-name">
          {identity}
          <span className="team-rv-tag">
            {member.memberSessionId ? t("team.review.reusedMember") : t("team.review.newMember")}
          </span>
        </span>
        {member.description ? <span className="team-rv-duty">{member.description}</span> : null}
      </span>
      <AnchoredMenu className="team-rv-chip-slot" open={open} onClose={onClose}
        menuClassName="context-menu team-rv-popover" label={identity} role="dialog"
        align="end" initialFocus="none"
        trigger={(ref) => (
          <button ref={ref} type="button" className="team-rv-chip" data-testid="team-review-route-chip"
            aria-haspopup="dialog" aria-expanded={open} disabled={locked} onClick={onToggle}>
            <span className="team-rv-chip-model">{chipModel}</span>
            {chipRest ? <span className="team-rv-chip-rest">{chipRest}</span> : null}
            <IconChevronDown size={12} aria-hidden className="team-rv-chip-caret" />
          </button>
        )}>
        <RoutePopover>
          <p className="team-rv-context">
            {t("team.review.contextLine", { context: t(`team.context.${member.contextKind}`) })}
          </p>
          <label className="team-rv-field">
            <span className="team-rv-field-label">{t("team.review.provider")}</span>
            <Select className="team-rv-select" data-testid={`review-provider-${member.name}`} value={member.selection.providerId} disabled={locked}
              onChange={(event) => {
                const next = providers.find((candidate) => candidate.id === event.target.value);
                const firstModel = next?.models[0]?.id;
                if (firstModel) onSelect(member.name, { providerId: event.target.value, modelId: firstModel });
              }}>
              {provider ? null : (
                <option value={member.selection.providerId}>
                  {t("team.review.missingProvider", { id: member.selection.providerId })}
                </option>
              )}
              {providers.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>{candidate.label}</option>
              ))}
            </Select>
          </label>
          <label className="team-rv-field">
            <span className="team-rv-field-label">{t("team.review.model")}</span>
            <Select className="team-rv-select" data-testid={`review-model-${member.name}`} value={member.selection.modelId} disabled={locked}
              onChange={(event) => onSelect(member.name, { modelId: event.target.value })}>
              {models.some((candidate) => candidate.id === member.selection.modelId) ? null : (
                <option value={member.selection.modelId}>
                  {t("team.review.missingModel", { id: member.selection.modelId })}
                </option>
              )}
              {models.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>{candidate.label}</option>
              ))}
            </Select>
          </label>
          <label className="team-rv-field">
            <span className="team-rv-field-label">{t("team.review.thinking")}</span>
            <Select className="team-rv-select" data-testid={`review-thinking-${member.name}`} value={member.selection.thinkingLevel} disabled={locked}
              onChange={(event) => {
                if (isSessionThinkingLevel(event.target.value)) {
                  onSelect(member.name, { thinkingLevel: event.target.value });
                }
              }}>
              {thinkingLevels.includes(member.selection.thinkingLevel) ? null : (
                <option value={member.selection.thinkingLevel} disabled>{thinkingLabel}</option>
              )}
              {thinkingLevels.map((level) => (
                <option key={level} value={level}>
                  {level === "omit" ? t("extensions.subagents.thinkingOmit") : t(`team.review.thinkingLevel.${level}`)}
                </option>
              ))}
            </Select>
          </label>
          {routeError ? <p className="team-rv-route-error" role="alert">{routeError.message}</p> : null}
        </RoutePopover>
      </AnchoredMenu>
    </div>
  );
}

/**
 * AnchoredMenu portals the popover to the body and reveals it only once it is
 * measured, so Tab from the chip would never reach the three selects. Focus the
 * first control as soon as the surface is visible (FD20 keeps every control a
 * real, keyboard-reachable one).
 */
function RoutePopover({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    let remaining = 4;
    const focusFirst = () => {
      const target = ref.current?.querySelector<HTMLSelectElement>("select");
      if (target && getComputedStyle(target).visibility !== "hidden") {
        target.focus({ preventScroll: true });
        return;
      }
      if (remaining-- > 0) frame = requestAnimationFrame(focusFirst);
    };
    frame = requestAnimationFrame(focusFirst);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <div className="team-rv-popover-body" ref={ref}>{children}</div>;
}
