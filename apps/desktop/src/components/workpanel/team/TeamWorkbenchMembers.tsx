import { useTranslation } from "react-i18next";
import type { TeamSnapshot } from "@pi-desktop/shared";
import { IconExternal, IconUsers } from "../../icons";
import { PixelAvatar } from "./PixelAvatar";
import { MemberIdentity } from "./MemberIdentity";
import { memberDetailLine, memberPhaseView, orderedMembers, teamLeadRow, type MemberDetailLine } from "../../../lib/team-workbench";
import { projectMemberIdentities, type TaskRow } from "../../../lib/team-presentation";
import type { MemberTaskTarget } from "./team-workbench-callbacks";

/** §4.4: the lead row first, then every member in visible-phase order. */
export function TeamWorkbenchMembers({ snapshot, rows, now, onOpenMember, onOpenMemberInMain }: {
  snapshot: TeamSnapshot;
  rows: readonly TaskRow[];
  now: number;
  onOpenMember: (target: MemberTaskTarget) => void;
  onOpenMemberInMain: (memberSessionId: string) => void;
}) {
  const { t } = useTranslation();
  const identities = new Map(projectMemberIdentities(snapshot.members, snapshot.paused)
    .map((identity) => [identity.sessionId, identity]));
  const lead = teamLeadRow(snapshot);
  const members = orderedMembers(snapshot);
  return (
    <>
      <div className="team-wb-section" data-testid="team-members-heading" data-count={members.length + 1}>
        <span>{t("team.workbench.members")}</span>
        <span className="team-wb-count">{members.length + 1}</span>
      </div>
      <div className="team-wb-member team-wb-lead" data-testid="team-member-lead" data-state={lead.state}>
        <span className="team-wb-avatar" data-phase={lead.state === "paused" ? "paused" : lead.state === "completed" ? "completed" : "running"}>
          <span className="team-wb-lead-tile"><IconUsers size={12} aria-hidden /></span>
          <i className="team-wb-avatar-dot" aria-hidden />
        </span>
        <span className="team-wb-member-copy">
          <span className="team-wb-member-name">{t("team.lead")}</span>
          <span className="team-wb-member-detail">{t(lead.detailKey, lead.detailParams)}</span>
        </span>
        <span className="team-wb-phase" data-tone={lead.tone}>{t(lead.phaseKey)}</span>
      </div>
      {members.map((member) => {
        const identity = identities.get(member.memberSessionId);
        const phase = memberPhaseView(member, snapshot.paused, now);
        const detail = memberDetailLine(member, rows);
        if (!identity) return null;
        const label = `${t(`team.roles.${identity.role}`)} ${identity.displayName}`;
        return (
          <div className="team-wb-member" key={member.memberSessionId} data-testid="team-member-row"
            data-member={member.memberSessionId} data-phase={phase.phase}>
            <button type="button" className="team-wb-member-main" onClick={() => onOpenMember({ memberSessionId: member.memberSessionId, label })}>
              <span className="team-wb-avatar" data-phase={phase.phase}>
                <PixelAvatar seed={member.memberSessionId} size={20} />
                <i className="team-wb-avatar-dot" aria-hidden />
              </span>
              <span className="team-wb-member-copy">
                <span className="team-wb-member-name">{label}</span>
                <span className="team-wb-member-detail">{detailText(detail, t)}</span>
              </span>
              <span className="team-wb-phase" data-tone={phase.tone}>
                {t(phase.labelKey)}{phase.clock ? ` · ${phase.clock}` : ""}
              </span>
            </button>
            <button type="button" className="team-wb-member-open" data-testid="team-member-open-main"
              title={t("team.openInMain")} aria-label={`${t("team.openInMain")} · ${label}`}
              onClick={() => onOpenMemberInMain(member.memberSessionId)}>
              <IconExternal size={16} aria-hidden />
            </button>
          </div>
        );
      })}
      {members.length === 0 ? <p className="team-wb-empty">{t("team.emptyRoster")}</p> : null}
    </>
  );
}

export function detailText(detail: MemberDetailLine, t: (key: string, params?: Record<string, string | number>) => string) {
  return "text" in detail ? detail.text : t(detail.key, detail.params);
}
