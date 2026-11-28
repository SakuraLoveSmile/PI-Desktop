import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from "react";
import { useTranslation } from "react-i18next";
import type {
  ContextInsightsRequest,
  ContextInsightsSnapshot,
  SessionSummary,
} from "@pi-desktop/shared";
import {
  IconActivity,
  IconPanelMaximize,
  IconPanelRestore,
  IconRefresh,
  IconShrink,
} from "../../components/icons";
import { Select, SegmentedControl, TooltipButton } from "../../components/ui";
import { useAppStore } from "../../stores/app-store";
import { closeContextInsightsDialog } from "../context-entry/dialog-state";
import { openContextInsights } from "../context-entry/open-context-insights";
import { ContextEvents } from "./ActivityView";
import { CompositionView } from "./CompositionView";
import { ContextBrowser } from "./ContextBrowser";
import { TranscriptActivity } from "./TranscriptActivity";
import {
  capturedContentSignature,
  hydrateCapturedRequest,
  relatedSessions,
  selectAgentRequests,
} from "./model";
import { requestBarState } from "./panel-model";
import {
  useContextInsightsPreferences,
  type ContextInsightsPreferences,
} from "./preferences";
import { RequestBar } from "./RequestBar";
import { observeContextInsights, readSelectedRequest } from "./service";

type Surface = "panel" | "dialog";
type View = "composition" | "content" | "activity";
const views: View[] = ["composition", "content", "activity"];
const viewLabels: Record<View, string> = {
  composition: "contextInsights.viewComposition",
  content: "contextInsights.viewContent",
  activity: "contextInsights.viewActivity",
};

export function ContextInsightsDashboard({
  sessionId,
  surface,
}: {
  sessionId: string;
  surface: Surface;
}) {
  return <SessionDashboard key={sessionId} sessionId={sessionId} surface={surface} />;
}

function SessionDashboard({ sessionId, surface }: { sessionId: string; surface: Surface }) {
  const { t } = useTranslation();
  const sessions = useAppStore((state) => state.sessions);
  const running = useAppStore((state) => state.runningSessions[sessionId]);
  const [compacting, setCompacting] = useState(false);
  const [snapshot, setSnapshot] = useState<ContextInsightsSnapshot | null>(null);
  const [error, setError] = useState(false);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [content, setContent] = useState<Record<string, ContextInsightsRequest>>({});
  const [contentLoading, setContentLoading] = useState(false);
  const [missingContentKey, setMissingContentKey] = useState<string | null>(null);
  const [agentFilter, setAgentFilter] = useState("main");
  const [selectedAgentName, setSelectedAgentName] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [preferences, updatePreferences] = useContextInsightsPreferences();
  const dashboardRef = useRef<HTMLElement>(null);
  const observer = useRef<ReturnType<typeof observeContextInsights> | null>(null);
  useEffect(() => {
    observer.current = observeContextInsights(
      sessionId,
      (data) => {
        setSnapshot(data);
        setError(false);
      },
      () => setError(true),
    );
    return () => {
      observer.current?.dispose();
      observer.current = null;
    };
  }, [sessionId]);
  useEffect(() => {
    const retained = new Set(snapshot?.requests.map((request) => request.id) ?? []);
    setContent((previous) => {
      const entries = Object.entries(previous).filter(([id]) => retained.has(id));
      return entries.length === Object.keys(previous).length
        ? previous
        : Object.fromEntries(entries);
    });
  }, [snapshot]);
  const requests = selectAgentRequests(snapshot?.requests ?? [], agentFilter);
  const inspectAgent = (scope: string, name = "") => {
    setAgentFilter(scope);
    setSelectedAgentName(name);
    setPinnedId(null);
    setPreviewId(null);
    dashboardRef.current?.scrollTo({ top: 0 });
  };
  const capturedAgents = new Map(
    (snapshot?.requests ?? []).flatMap((request) =>
      request.parentToolCallId
        ? [[request.parentToolCallId, request.agentName ?? t("contextInsights.member")] as [string, string]]
        : [],
    ),
  );
  const selectedMetadata = requestBarState({ requests, pinnedId, previewId }).selected;
  const requestId = selectedMetadata?.id;
  const contentSignature = selectedMetadata ? capturedContentSignature(selectedMetadata) : "";
  const contentKey = `${requestId ?? ""}:${contentSignature}`;
  const selectedIndex = requests.findIndex((request) => request.id === requestId);
  const priorRequests = requests.slice(0, Math.max(0, selectedIndex));
  const baselineRequest =
    preferences.granularity === "turn"
      ? priorRequests
          .filter(
            (request) => !selectedMetadata?.turnId || request.turnId !== selectedMetadata.turnId,
          )
          .at(-1)
      : priorRequests.at(-1);
  useEffect(() => {
    const cached = selectedMetadata
      ? hydrateCapturedRequest(selectedMetadata, content[selectedMetadata.id])
      : undefined;
    if (!selectedMetadata || cached || contentKey === missingContentKey) {
      setContentLoading(false);
      return;
    }
    const controller = new AbortController();
    setContentLoading(true);
    void readSelectedRequest(sessionId, selectedMetadata, controller.signal)
      .then((request) => {
        if (controller.signal.aborted) return;
        if (request) setContent((previous) => ({ ...previous, [request.id]: request }));
        else setMissingContentKey(contentKey);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError(true);
          setMissingContentKey(contentKey);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setContentLoading(false);
      });
    return () => controller.abort();
  }, [content, contentKey, contentSignature, missingContentKey, requestId, sessionId]);
  const selectedContent = selectedMetadata
    ? hydrateCapturedRequest(selectedMetadata, content[selectedMetadata.id])
    : undefined;
  const teamSessions = relatedSessions(sessions, sessionId).filter((session) => session.id !== sessionId);
  const refresh = () => {
    setContent({});
    setMissingContentKey(null);
    setRefreshKey((value) => value + 1);
    void observer.current?.refresh();
  };
  const moveSurface = () => {
    if (surface === "dialog") closeContextInsightsDialog();
    updatePreferences({ placement: surface === "panel" ? "modal" : "panel" });
    openContextInsights(sessionId, useAppStore.getState().openWorkPanelTabForSession);
  };
  return (
    <ContextInsightsDashboardView
      ref={dashboardRef}
      sessionId={sessionId}
      surface={surface}
      snapshot={snapshot}
      requests={requests}
      selectedMetadata={selectedMetadata}
      selectedContent={selectedContent}
      baselineRequest={baselineRequest}
      contentLoading={
        contentLoading || Boolean(requestId && !selectedContent && contentKey !== missingContentKey)
      }
      error={error}
      preferences={preferences}
      onPreferences={updatePreferences}
      pinnedId={pinnedId}
      previewId={previewId}
      onPin={setPinnedId}
      onPreview={setPreviewId}
      agentFilter={agentFilter}
      selectedAgentName={selectedAgentName}
      onAgentScope={inspectAgent}
      capturedAgents={[...capturedAgents]}
      teamSessions={teamSessions}
      refreshKey={refreshKey}
      running={Boolean(running)}
      compacting={compacting}
      onRefresh={refresh}
      onCompact={() => {
        const state = useAppStore.getState();
        if (state.activeSessionId !== sessionId || state.runningSessions[sessionId]) return;
        setCompacting(true);
        void state
          .compactContext()
          .then(() => observer.current?.refresh())
          .catch(() => setError(true))
          .finally(() => setCompacting(false));
      }}
      onMoveSurface={moveSurface}
    />
  );
}

export function ContextInsightsDashboardView({
  ref,
  sessionId,
  surface,
  snapshot,
  requests,
  selectedMetadata,
  selectedContent,
  baselineRequest,
  contentLoading,
  error,
  preferences,
  onPreferences,
  pinnedId,
  previewId,
  onPin,
  onPreview,
  agentFilter,
  selectedAgentName,
  onAgentScope,
  capturedAgents,
  teamSessions,
  refreshKey,
  running,
  compacting,
  onRefresh,
  onCompact,
  onMoveSurface,
}: {
  ref?: Ref<HTMLElement>;
  sessionId: string;
  surface: Surface;
  snapshot: ContextInsightsSnapshot | null;
  requests: ContextInsightsRequest[];
  selectedMetadata?: ContextInsightsRequest;
  selectedContent?: ContextInsightsRequest;
  baselineRequest?: ContextInsightsRequest;
  contentLoading: boolean;
  error: boolean;
  preferences: ContextInsightsPreferences;
  onPreferences: (patch: Partial<ContextInsightsPreferences>) => void;
  pinnedId: string | null;
  previewId: string | null;
  onPin: (id: string | null) => void;
  onPreview: (id: string | null) => void;
  agentFilter: string;
  selectedAgentName: string;
  onAgentScope: (scope: string, name?: string) => void;
  capturedAgents: Array<[string, string]>;
  teamSessions: SessionSummary[];
  refreshKey: number;
  running: boolean;
  compacting: boolean;
  onRefresh: () => void;
  onCompact: () => void;
  onMoveSurface: () => void;
}) {
  const { t } = useTranslation();
  const uid = useId();
  const [activeView, setActiveView] = useState<View>("composition");
  const inspectAgent = (scope: string, name: string) => {
    onAgentScope(scope, name);
    if (surface === "panel") setActiveView("composition");
  };
  const content: Record<View, ReactNode> = {
    composition: selectedMetadata && snapshot ? (
      <CompositionView
        request={selectedMetadata}
        requests={requests}
        baselineRequest={baselineRequest}
        events={snapshot.events}
        snapshot={snapshot}
        preferences={preferences}
        onPreferences={onPreferences}
        pinnedId={pinnedId}
        onPin={onPin}
        onPreview={onPreview}
      />
    ) : null,
    content: (
      <ContextBrowser
        request={selectedContent}
        baselineRequest={baselineRequest}
        loading={contentLoading}
        toolSort={preferences.toolSort}
        onToolSort={(toolSort) => onPreferences({ toolSort })}
      />
    ),
    activity: (
      <>
        {snapshot && <ContextEvents requests={requests} events={snapshot.events} />}
        <TranscriptActivity
          sessionId={sessionId}
          preferences={preferences}
          onPreferences={onPreferences}
          onInspectAgent={inspectAgent}
          refreshKey={refreshKey}
          teamSessions={teamSessions}
        />
      </>
    ),
  };
  return (
    <section
      ref={ref}
      className="context-insights ci-dashboard"
      data-surface={surface}
      aria-label={t("contextInsights.title")}
    >
      <header className="ci-panel-head">
        <Select
          className="ci-scope"
          aria-label={t("contextInsights.agentScope")}
          value={agentFilter}
          onChange={(event) => onAgentScope(event.target.value)}
        >
          <option value="main">{t("contextInsights.mainAgent")}</option>
          <option value="all">{t("contextInsights.allAgents")}</option>
          {capturedAgents.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          {agentFilter !== "main" && agentFilter !== "all" && !capturedAgents.some(([id]) => id === agentFilter) && (
            <option value={agentFilter}>{selectedAgentName || t("contextInsights.member")}</option>
          )}
        </Select>
        <div className="ci-head-actions">
          <TooltipButton
            type="button"
            className="ci-icon-btn"
            tooltip={t("contextInsights.compactNow")}
            disabled={running || compacting}
            onClick={onCompact}
          ><IconShrink size={14} /></TooltipButton>
          <TooltipButton
            type="button"
            className="ci-icon-btn"
            tooltip={t("contextInsights.refresh")}
            onClick={onRefresh}
          ><IconRefresh size={14} /></TooltipButton>
          <TooltipButton
            type="button"
            className="ci-icon-btn"
            tooltip={t(surface === "panel" ? "contextInsights.openInDialog" : "contextInsights.dockToPanel")}
            onClick={onMoveSurface}
          >
            {surface === "panel" ? <IconPanelMaximize size={14} /> : <IconPanelRestore size={14} />}
          </TooltipButton>
        </div>
      </header>
      {error && <p className="ci-notice" role="alert">{t("contextInsights.error")}</p>}
      {!snapshot ? (
        error ? null : <p role="status">{t("contextInsights.loading")}</p>
      ) : !requests.length || !selectedMetadata ? (
        <div className="ci-empty">
          <IconActivity size={24} />
          <strong>{t("contextInsights.empty")}</strong>
          <p>{t("contextInsights.historical")}</p>
        </div>
      ) : (
        <>
          <RequestBar
            requests={requests}
            pinnedId={pinnedId}
            previewId={previewId}
            onPin={onPin}
            onPreview={onPreview}
          />
          {surface === "panel" ? (
            <>
              <SegmentedControl
                className="ci-view-tabs"
                role="tablist"
                label={t("contextInsights.views")}
                value={activeView}
                onChange={setActiveView}
                options={views.map((value) => ({
                  value,
                  label: t(viewLabels[value]),
                  id: `${uid}-tab-${value}`,
                  controls: `${uid}-view-${value}`,
                }))}
              />
              {views.map((value) => (
                <div
                  key={value}
                  role="tabpanel"
                  id={`${uid}-view-${value}`}
                  aria-labelledby={`${uid}-tab-${value}`}
                  className="ci-view"
                  data-view={value}
                  hidden={value !== activeView}
                >{content[value]}</div>
              ))}
            </>
          ) : (
            <>
              <div className="ci-columns">
                <section className="ci-view" data-view="composition">{content.composition}</section>
                <section className="ci-view" data-view="content">{content.content}</section>
              </div>
              <div className="ci-activity-row">
                <section className="ci-view" data-view="activity">{content.activity}</section>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
