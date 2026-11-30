import { useTranslation } from "react-i18next";
import { Button } from "../../components/ui";
import { IconChat } from "../../components/icons";
import { shortenPath, type SessionIndexRecord } from "../../lib/project-archive";

export function HistoricalProjectSessions({ groups, onOpen }: {
  groups: { id: string; name: string; sessions: SessionIndexRecord[] }[];
  onOpen: (sessionId: string) => void;
}) {
  const { t } = useTranslation();
  if (!groups.length) return null;
  return (
    <section className="projects-group" aria-labelledby="historical-project-sessions">
      <h3 className="projects-group-label" id="historical-project-sessions">{t("project.historicalSessions")}</h3>
      {groups.map(({ id, name, sessions }) => (
        <details key={id} className="projects-row-block" data-history-project={id}>
          <summary className="projects-row">
            <span className="projects-name-text">{name}</span>
            <span className="projects-name-path">{id}</span>
            <span className="projects-name-sessions">{t("project.sessionsCount", { count: sessions.length })}</span>
          </summary>
          <div className="projects-detail-tasks">
            {sessions.map((session) => (
              <Button key={session.id} variant="ghost" className="projects-detail-task" onClick={() => onOpen(session.id)}>
                <IconChat size={13} aria-hidden />
                <span className="projects-detail-task-title">{session.title || session.id}</span>
                {session.projectPath && <span className="projects-detail-task-updated">{shortenPath(session.projectPath)}</span>}
              </Button>
            ))}
          </div>
        </details>
      ))}
    </section>
  );
}
