import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TeamExecutionDecision, TeamSnapshot } from "@pi-desktop/shared";
import { buildTeamTaskRows } from "../../../lib/team-presentation";
import { teamAttentionItems, teamStatusLine } from "../../../lib/team-workbench";
import { TeamAttentionStrip } from "./TeamAttentionStrip";
import { TeamProgress } from "./TeamProgress";
import { TeamWorkbenchHeader } from "./TeamWorkbenchHeader";
import { TeamWorkbenchMembers } from "./TeamWorkbenchMembers";
import { TeamWorkbenchTasks } from "./TeamWorkbenchTasks";
import type { MemberTaskTarget, TaskTarget } from "./team-workbench-callbacks";
import "../../../styles/team-workbench.css";

/**
 * §4.1–§4.5: the Team workbench. Presentational on purpose — the panel passes the
 * Host snapshot in, and the fidelity harness renders the same component from the
 * design fixture, so the frames and the app cannot drift apart.
 */
export function TeamWorkbench({ snapshot, now, refreshFailed, resuming, leadDecision, onResume, onRefresh,
  onOpenPanorama, onOpenTask, onOpenMember, onOpenMemberInMain }: {
  snapshot: TeamSnapshot;
  now: number;
  refreshFailed: boolean;
  resuming: boolean;
  leadDecision?: TeamExecutionDecision | null;
  onResume: () => void;
  onRefresh: () => void;
  onOpenPanorama: () => void;
  onOpenTask: (target: TaskTarget) => void;
  onOpenMember: (target: MemberTaskTarget) => void;
  onOpenMemberInMain: (memberSessionId: string) => void;
}) {
  const { t } = useTranslation();
  const [attentionExpanded, setAttentionExpanded] = useState(false);
  const rows = useMemo(
    () => buildTeamTaskRows(snapshot.tasks, snapshot.members, snapshot.readiness, snapshot.paused),
    [snapshot.tasks, snapshot.members, snapshot.readiness, snapshot.paused],
  );
  const items = useMemo(
    () => teamAttentionItems(snapshot, rows, { refreshFailed }),
    [snapshot, rows, refreshFailed],
  );
  const status = teamStatusLine(snapshot, false);
  const leadOnly = leadDecision?.strategy === "lead_only" && leadDecision.reason;
  return (
    <div className="team-workbench">
      <TeamWorkbenchHeader status={status} onOpenPanorama={onOpenPanorama} onRefresh={onRefresh} />
      {leadOnly ? (
        <section className="team-wb-decision" data-testid="team-lead-decision">
          <span className="team-wb-decision-label">{t("team.review.leadOnlyReason")}</span>
          <p className="team-wb-decision-text">{leadDecision.reason}</p>
        </section>
      ) : null}
      {items.length > 0 ? (
        <TeamAttentionStrip items={items} expanded={attentionExpanded}
          onToggleExpanded={() => setAttentionExpanded((open) => !open)}
          resuming={resuming} onResume={onResume} onRetry={onRefresh}
          onOpenTask={onOpenTask} onOpenMember={onOpenMember} />
      ) : null}
      {rows.length > 0 ? <TeamProgress snapshot={snapshot} rows={rows} /> : null}
      <TeamWorkbenchMembers snapshot={snapshot} rows={rows} now={now}
        onOpenMember={onOpenMember} onOpenMemberInMain={onOpenMemberInMain} />
      <div className="team-wb-divider" />
      <TeamWorkbenchTasks rows={rows} paused={snapshot.paused} onOpenTask={onOpenTask} />
      <div className="team-wb-spacer" />
    </div>
  );
}
