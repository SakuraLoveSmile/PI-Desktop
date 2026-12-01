import { useTranslation } from "react-i18next";
import { useTeamSnapshot } from "../../../hooks/useTeamSnapshot";
import { composerModelDisplayName } from "../../../lib/composer-models";
import { localizedTeamSnapshotError, memberFocusTask, memberVisualPhase, projectMemberIdentities } from "../../../lib/team-presentation";
import { useAppStore } from "../../../stores/app-store";
import { Button } from "../../ui";
import { TeamMemberTabHeader } from "./TeamMemberTabHeader";
import { TeamMemberTranscript } from "./TeamMemberTranscript";

export function TeamMemberTab({ teamSessionId, memberSessionId, onOpenTask, onSelectSession }: {
  teamSessionId: string; memberSessionId: string;
  onOpenTask: (taskId: string, subject: string) => void;
  onSelectSession?: (sessionId: string) => void;
}) {
  const { t } = useTranslation();
  const { snapshot, error, refresh } = useTeamSnapshot(teamSessionId);
  // FD24: the meta line names the model the way the composer names it, so the provider
  // lookup happens here and the header only renders the string it is handed.
  const providers = useAppStore((state) => state.providers);
  const member = snapshot?.members.find((item) => item.memberSessionId === memberSessionId);
  const identity = projectMemberIdentities(snapshot?.members ?? [], snapshot?.paused).find((item) => item.sessionId === memberSessionId);
  const focus = member ? memberFocusTask(member, snapshot?.tasks ?? []) : undefined;
  const phase = member?.phase ?? "idle";
  const provider = providers.find((candidate) => candidate.id === member?.providerId);
  return (
    <section className="team-work-tab" data-testid="team-member-tab" aria-label={t("team.memberDetail")}>
      <TeamMemberTabHeader
        identity={identity}
        modelLabel={member?.modelId ? composerModelDisplayName(provider, member.modelId) : undefined}
        providerName={provider ? provider.name || provider.id : undefined}
        contextKind={member?.contextKind}
        phase={member ? memberVisualPhase(member, Boolean(snapshot?.paused)) : undefined}
        focusSubject={focus?.subject}
        onOpenTask={focus ? () => onOpenTask(focus.taskId, focus.subject) : undefined}
        onSelectSession={onSelectSession ? () => onSelectSession(memberSessionId) : undefined}
      />
      {error ? <div className="team-error-state team-error-banner" role="alert">
        <span>{localizedTeamSnapshotError(error, t)}</span>
        <Button size="sm" onClick={() => void refresh()}>{t("team.retry")}</Button>
      </div> : null}
      <TeamMemberTranscript key={memberSessionId} memberSessionId={memberSessionId} teamSessionId={teamSessionId} isRunning={phase === "running"} tabBody />
    </section>
  );
}
