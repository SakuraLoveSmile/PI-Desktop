import { useTranslation } from "react-i18next";
import type { SessionSummary } from "@pi-desktop/shared";
import { IconExternal } from "../../components/icons";
import { Button, TooltipButton } from "../../components/ui";
import { useAppStore } from "../../stores/app-store";
import type { transcriptAgents } from "./transcript-model";

type CapturedAgent = ReturnType<typeof transcriptAgents>[number];

export function AgentsSection({
  sessionId,
  subagents,
  teamSessions,
  onInspectAgent,
}: {
  sessionId: string;
  subagents: CapturedAgent[];
  teamSessions: SessionSummary[];
  onInspectAgent: (callId: string, name: string) => void;
}) {
  const { t } = useTranslation();
  const openSubagent = useAppStore((state) => state.openSubagentTab);
  const selectSession = useAppStore((state) => state.selectSession);
  if (!subagents.length && !teamSessions.length) return null;
  return (
    <section className="ci-sec ci-agents">
      <div className="ci-sec-head"><h3>{t("contextInsights.agents")}</h3></div>
      {subagents.length > 0 && (
        <div className="ci-agent-group">
          <h4>{t("contextInsights.subagents")}</h4>
          {subagents.map((agent) => (
            <div key={agent.id} className="ci-agent-row">
              <Button
                variant="ghost"
                className="ci-agent-name"
                aria-label={t("contextInsights.inspectAgent", { name: agent.name })}
                onClick={() => onInspectAgent(agent.callId, agent.name)}
              >
                {agent.parent ? `↳ ${agent.name}` : agent.name}
              </Button>
              <span
                className="ci-status"
                data-running={agent.status === "running"}
                aria-hidden="true"
              />
              <span className="ci-agent-status">{agent.status}</span>
              <TooltipButton
                type="button"
                className="ci-icon-btn"
                tooltip={t("contextInsights.openAgent", { name: agent.name })}
                onClick={() => {
                  if (useAppStore.getState().activeSessionId === sessionId)
                    openSubagent(agent.id, agent.name);
                }}
              >
                <IconExternal size={13} />
              </TooltipButton>
            </div>
          ))}
        </div>
      )}
      {teamSessions.length > 0 && (
        <div className="ci-agent-group">
          <h4>{t("contextInsights.teamSessions")}</h4>
          {teamSessions.map((session) => (
            <div key={session.id} className="ci-agent-row">
              <Button
                variant="ghost"
                className="ci-agent-name"
                aria-label={t("contextInsights.openSession", { title: session.title })}
                onClick={() => void selectSession(session.id)}
              >
                {session.title}
              </Button>
              <span className="ci-agent-status">
                {t(`contextInsights.${session.team?.role ?? "session"}`)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
