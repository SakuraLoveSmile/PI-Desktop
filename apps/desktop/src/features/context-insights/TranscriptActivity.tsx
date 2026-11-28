import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { SessionSummary, UiMessage } from "@pi-desktop/shared";
import { IconFileText } from "../../components/icons";
import { Button, Select } from "../../components/ui";
import { api } from "../../lib/api";
import { useAppStore } from "../../stores/app-store";
import { AgentsSection } from "./AgentsSection";
import { formatDuration } from "./format";
import { count } from "./model";
import type { ContextInsightsPreferences } from "./preferences";
import { readableValue, transcriptAgents, transcriptFileOperations } from "./transcript-model";

export function TranscriptActivity({
  sessionId,
  preferences,
  onPreferences,
  onInspectAgent,
  refreshKey,
  teamSessions,
}: {
  sessionId: string;
  preferences: ContextInsightsPreferences;
  onPreferences: (patch: Partial<ContextInsightsPreferences>) => void;
  onInspectAgent: (callId: string, name: string) => void;
  refreshKey: number;
  teamSessions: SessionSummary[];
}) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [before, setBefore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState("all");
  const [pageBefore, setPageBefore] = useState<number | undefined>();
  const previousRefresh = useRef(refreshKey);
  const openFile = useAppStore((state) => state.openFileInWorkPanel);
  const liveMessages = useAppStore((state) =>
    state.activeSessionId === sessionId ? state.messages : null,
  );
  useEffect(() => {
    if (previousRefresh.current !== refreshKey && pageBefore !== undefined) {
      previousRefresh.current = refreshKey;
      setPageBefore(undefined);
      return;
    }
    previousRefresh.current = refreshKey;
    let disposed = false;
    setLoading(true);
    void api
      .getSession(sessionId, {
        messageLimit: 200,
        ...(pageBefore === undefined ? {} : { messageBefore: pageBefore }),
      })
      .then(({ session }) => {
        if (disposed || !session || session.id !== sessionId) return;
        setMessages((previous) =>
          pageBefore === undefined ? session.messages : [...session.messages, ...previous],
        );
        setBefore(session.hasMoreBefore ? (session.messageStart ?? null) : null);
        setError(false);
      })
      .catch(() => {
        if (!disposed) setError(true);
      })
      .finally(() => {
        if (!disposed) setLoading(false);
      });
    return () => {
      disposed = true;
    };
  }, [pageBefore, refreshKey, sessionId]);
  const merged = [
    ...new Map(
      [...messages, ...(liveMessages ?? [])].map((message) => [message.id, message]),
    ).values(),
  ];
  const allOperations = transcriptFileOperations(merged);
  const fileCalls = new Map<string, number>();
  for (const operation of allOperations)
    fileCalls.set(operation.path, (fileCalls.get(operation.path) ?? 0) + 1);
  const operations = allOperations
    .filter((row) => filter === "all" || row.kind === filter)
    .sort((a, b) =>
      preferences.fileSort === "name"
        ? a.path.localeCompare(b.path)
        : preferences.fileSort === "calls"
          ? (fileCalls.get(b.path) ?? 0) - (fileCalls.get(a.path) ?? 0)
          : new Date(b.at).getTime() - new Date(a.at).getTime(),
    );
  const agents = transcriptAgents(merged);
  const tools = merged.filter((message) => message.role === "tool");
  const timed = tools.filter((message) => message.toolDurationMs !== undefined);
  const toolMs = timed.reduce((sum, message) => sum + (message.toolDurationMs ?? 0), 0);
  return (
    <>
      <section className="ci-sec ci-files">
        <div className="ci-sec-head"><h3>{t("contextInsights.files")}</h3></div>
        <p className="ci-muted">{t("contextInsights.transcriptSample", { count: count(merged.length) })}</p>
        <dl className="ci-values ci-file-stats">
          <div><dt>{t("contextInsights.toolCalls")}</dt><dd>{count(tools.length)}</dd></div>
          <div><dt>{t("contextInsights.toolDuration")}</dt><dd>{formatDuration(timed.length ? toolMs : undefined, t)}</dd></div>
          <div>
            <dt>{t("contextInsights.humanInputs")}</dt>
            <dd>{count(merged.filter((message) => message.role === "user" && !message.parentToolCallId).length)}</dd>
          </div>
        </dl>
        <div className="ci-controls ci-file-controls">
          <Select
            value={filter}
            aria-label={t("contextInsights.fileFilter")}
            onChange={(event) => setFilter(event.target.value)}
          >
            {["all", "read", "write", "edit", "search"].map((value) => (
              <option key={value} value={value}>{t(`contextInsights.${value}`)}</option>
            ))}
          </Select>
          <Select
            value={preferences.fileSort}
            aria-label={t("contextInsights.fileSort")}
            onChange={(event) =>
              onPreferences({
                fileSort:
                  event.target.value === "name"
                    ? "name"
                    : event.target.value === "calls"
                      ? "calls"
                      : "recent",
              })
            }
          >
            <option value="recent">{t("contextInsights.recent")}</option>
            <option value="name">{t("contextInsights.name")}</option>
            <option value="calls">{t("contextInsights.callCount")}</option>
          </Select>
        </div>
        {error && <p className="ci-notice" role="alert">{t("contextInsights.error")}</p>}
        {loading && <p role="status">{t("contextInsights.loading")}</p>}
        {!operations.length && !loading && <p className="ci-muted">{t("contextInsights.noFiles")}</p>}
        <div className="ci-operation-list">
          {operations.map((operation) => (
            <details key={operation.id} className="ci-file-row">
              <summary>
                <IconFileText size={13} />
                <span className="ci-file-path">{t(`contextInsights.${operation.kind}`)} · {operation.path}</span>
                <span>{formatDuration(operation.durationMs, t)}</span>
                <span>
                  {operation.lineDelta === undefined
                    ? ""
                    : `≈${operation.lineDelta >= 0 ? "+" : ""}${operation.lineDelta} ${t("contextInsights.lines")}`}
                </span>
              </summary>
              <Button
                size="sm"
                aria-label={t("contextInsights.openFile", { path: operation.path })}
                onClick={() => {
                  if (useAppStore.getState().activeSessionId === sessionId)
                    openFile(operation.path);
                }}
              >
                {t("contextInsights.openFile", { path: operation.path })}
              </Button>
              <pre className="ci-content">{readableValue(operation.args)}</pre>
              <pre className="ci-content">{readableValue(operation.result)}</pre>
            </details>
          ))}
        </div>
        {before !== null && (
          <Button size="sm" disabled={loading} onClick={() => setPageBefore(before)}>
            {t("contextInsights.loadEarlier")}
          </Button>
        )}
      </section>
      <AgentsSection
        sessionId={sessionId}
        subagents={agents}
        teamSessions={teamSessions}
        onInspectAgent={onInspectAgent}
      />
    </>
  );
}
