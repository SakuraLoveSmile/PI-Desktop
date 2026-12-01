import { Button } from "../../../components/ui";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { PlanProposal, UiMessage } from "@pi-desktop/shared";
import { useAppStore } from "../../../stores/app-store";
import { useTranscriptView } from "../../../hooks/use-transcript-view";
import type { GoalActivityReportState } from "../../../stores/runtime/goal-activity-runtime";
import type { ActivityAttentionItem } from "./activity-rail-types";
import { useSessionActivity } from "../../../hooks/useSessionActivity";
import { mergeActivitySubagents } from "../../../stores/runtime/session-activity-runtime";
import { useTeamSnapshot } from "../../../hooks/useTeamSnapshot";
import { localTeamSessionId, memberPhaseLabelKey, memberVisualPhase } from "../../../lib/team-presentation";
import { resolvePlanArtifactPath } from "../../../lib/plan-artifact";
import { browserPluginTab, fileWorkPanelTab, goalReportWorkPanelTab, panoramaWorkPanelTab, subagentWorkPanelTab, teamWorkPanelTab, toolWorkPanelTab } from "../../../lib/work-panel-tabs";
import { openContextInsights } from "../../context-entry/open-context-insights";
import { activityPlans, activityResources, activitySubagents } from "./session-activity-model";
import { SessionActivityRail, type ActivityRailItem } from "./SessionActivityRail";
import { ActivityTeamTasksSection } from "./ActivityTeamTasksSection";
import { ActivityTodosSection } from "./ActivityTodosSection";
import { BackgroundProcessDetails } from "./BackgroundProcessDetails";
import { SessionSkillSuggestions } from "./SessionSkillSuggestions";
import { sessionSkillSuggestions } from "./session-skill-suggestions";
import { useBackgroundProcessList } from "./use-background-process-list";
import { useActivityServerStop } from "./use-activity-server-stop";
import { backgroundProcessName } from "./activity-rail-presentation";
import { GoalActivityRow } from "./GoalActivityRow";
import { GoalFoldedSummary } from "./GoalFoldedSummary";
import { activityMcpReferences, type McpReconnectTarget } from "./activity-mcp-rows";
import { useActivityMcpServers } from "./use-activity-mcp-servers";
import { useActivityWorkspace } from "./use-activity-workspace";
import { useSessionSummary } from "./use-session-summary";
import { useOverviewMetadata } from "../../../hooks/useOverviewMetadata";

const EMPTY_HISTORY: PlanProposal[] = [];
const EMPTY_PERMISSIONS: NonNullable<ReturnType<typeof useAppStore.getState>["pendingPermissions"][string]> = [];

/** A retained pane owns its data, navigation callbacks, disclosure and drafts. */
export function SessionActivity({ sessionId, messages, visible, rangeLimited }: {
  sessionId: string; messages: UiMessage[]; visible: boolean; rangeLimited: boolean;
}) {
  const { t } = useTranslation();
  const transcript = useTranscriptView(sessionId);
  const permissions = useAppStore((state) => state.pendingPermissions[sessionId] ?? EMPTY_PERMISSIONS);
  const session = useAppStore((state) => state.sessions.find((item) => item.id === sessionId));
  const running = useAppStore((state) => state.runningSessions[sessionId] ?? false);
  const pending = useAppStore((state) => state.pendingPlans[sessionId]);
  const checkpoint = useAppStore((state) => state.planCheckpoints[sessionId]);
  const history = useAppStore((state) => state.planHistory[sessionId] ?? EMPTY_HISTORY);
  const open = useAppStore((state) => state.openWorkPanelTabForSession);
  const showToast = useAppStore((state) => state.showToast);
  const supported = Boolean(session && (session.source ?? "desktop") === "desktop" && !sessionId.startsWith("remote:") && !sessionId.startsWith("native-pi:"));
  const teamId = localTeamSessionId(session);
  const team = useTeamSnapshot(teamId, { enabled: visible && supported && Boolean(teamId) });
  // The checklist and the board summary each decide their own rows; only their counts are needed here.
  const todoCount = useAppStore((state) => state.sessionTodos[sessionId]?.todos.length ?? 0);
  const teamTaskCount = team.snapshot ? team.snapshot.tasks.filter((task) => !task.deleted).length : 0;
  const processes = useBackgroundProcessList(sessionId, visible && supported);
  const serverStop = useActivityServerStop(sessionId, processes.refresh, (id) => {
    const command = processes.processes.find((process) => process.id === id)?.command;
    showToast(t("panel.activity.server.stopFailed", { name: command ? backgroundProcessName(command) : id }), { variant: "error" });
  });
  const [selectedProcess, setSelectedProcess] = useState<string | null>(null);
  const [reportStates, setReportStates] = useState<Record<string, GoalActivityReportState>>({});
  const onReportStateChange = useCallback((executionId: string, reportState: GoalActivityReportState) => {
    const key = `${sessionId}:${executionId}`;
    setReportStates((current) => current[key] === reportState ? current : { ...current, [key]: reportState });
  }, [sessionId]);
  const plans = useMemo(() => activityPlans(sessionId, pending, checkpoint, history), [sessionId, pending, checkpoint, history]);
  const aggregate = useSessionActivity(sessionId, visible && supported);
  const loadedResources = useMemo(() => activityResources(messages), [messages]);
  const resources = aggregate.snapshot ?? loadedResources;
  const workspace = useActivityWorkspace({ sessionId, visible, supported });
  // A Team member's activity is read through its Team, and it has no summary of its own.
  const summary = useSessionSummary({ sessionId, visible, supported: supported && session?.team?.role !== "member", running,
    onRefreshFailed: () => showToast(t("panel.activity.summary.refreshFailed"), { variant: "error" }) });
  // The canonical session metadata (title, Team relation) refreshes only while this summary is on screen; it used to be
  // the Overview tab's job, and the rail is the one place that shows the session now.
  const { error: metadataError } = useOverviewMetadata(sessionId, visible);
  const mcpTools = resources.references.mcp;
  const mcpServers = useActivityMcpServers(session?.projectPath ?? undefined, visible && supported && mcpTools.length > 0, mcpTools.map((tool) => tool.label).join("\n"));
  // The row spins and settles by itself, so only a server that still cannot be reached is said aloud, as the Extensions page does.
  const reconnectMcp = (target: McpReconnectTarget) => {
    void mcpServers.reconnect(target).then((status) => {
      if (status?.state !== "failed") return;
      showToast(`${target.label}: ${status.authRequired ? t("extensions.mcp.authRequired") : status.message?.trim() || t("extensions.mcp.testFailed")}`, { variant: "error" });
    }, (error: unknown) => showToast(`${target.label}: ${error instanceof Error ? error.message : String(error)}`, { variant: "error" }));
  };
  const loadedSubagents = useMemo(() => activitySubagents(messages, running), [messages, running]);
  const subagents = useMemo(() => aggregate.snapshot
    ? mergeActivitySubagents(aggregate.snapshot.subagents, loadedSubagents) : loadedSubagents,
  [aggregate.snapshot, loadedSubagents]);
  const aggregateNotice = supported && (aggregate.error || aggregate.loading || aggregate.snapshot?.limited) ?
    <div className="session-activity-range-notice" role={aggregate.error ? "alert" : "status"}>
      {aggregate.error ? <>{!aggregate.snapshot && <p>{t("panel.activity.aggregateUnavailable")}</p>}<p>{aggregate.error}</p>
        <Button variant="ghost" size="sm" onClick={() => void aggregate.refresh()}>{t("panel.activity.aggregateRetry")}</Button></>
        : aggregate.loading ? <p>{t("panel.activity.aggregateLoading")}</p>
        : <p>{t("panel.activity.aggregateLimited")}</p>}
    </div> : undefined;
  const planRows: ActivityRailItem[] = plans.map((proposal) => {
    const onOpen = proposal.artifact?.relativePath ? () => {
      void resolvePlanArtifactPath(proposal).then((resolved) => {
        if (resolved) open(sessionId, fileWorkPanelTab(resolved.path));
      }).catch((error: unknown) => showToast(error instanceof Error ? error.message : String(error), { variant: "error" }));
    } : undefined;
    return {
      id: proposal.id, label: proposal.title.trim() || proposal.question.trim() || proposal.kind,
      status: proposal.executionState ?? proposal.status,
      attentionStatus: reportStates[`${sessionId}:${proposal.executionId}`] === "failed" ? "failed"
        : ["fallback", "blocked"].includes(reportStates[`${sessionId}:${proposal.executionId}`] ?? "") ? "degraded" : undefined,
      statusLabel: t(`panel.overview.status.${proposal.executionState ?? proposal.status}`),
      ...((proposal.executionKind ?? proposal.kind) === "goal" && proposal.executionId ? {
        content: <GoalActivityRow sessionId={sessionId} proposal={proposal} visible={visible && supported} onOpenArtifact={onOpen} onReportStateChange={onReportStateChange} />,
        foldedSummary: (fallback: string) => <GoalFoldedSummary sessionId={sessionId} proposal={proposal} visible={visible && supported} fallback={fallback} />,
      } : {}),
      ...(onOpen ? { onOpen } : {}),
    };
  });
  // A Goal is a run the person asked for, a plan is something to approve or follow: the rail lists them as two sections.
  const isGoalProposal = (proposal: PlanProposal) => (proposal.executionKind ?? proposal.kind) === "goal";
  const goalRows = planRows.filter((_, index) => isGoalProposal(plans[index]));
  const planOnlyRows = planRows.filter((_, index) => !isGoalProposal(plans[index]));
  const agents: ActivityRailItem[] = subagents.map((agent) => ({
    id: agent.delegationId, label: agent.agentName || t("chat.subagentUnnamed"), detail: agent.task,
    status: agent.status, statusLabel: t(`panel.activity.status.${agent.status}`),
    timing: agent.timing,
    onOpen: () => open(sessionId, subagentWorkPanelTab(agent.delegationId, agent.agentName || t("chat.subagentUnnamed"))),
  }));
  const teamMembers: ActivityRailItem[] = [];
  if (teamId && team.snapshot) for (const member of team.snapshot.members) {
    if (member.memberSessionId === sessionId) continue;
    teamMembers.push({ id: `team:${member.memberSessionId}`, label: member.presentation?.displayName || member.name,
      detail: member.description, roleLabel: member.presentation ? t(`team.roles.${member.presentation.role}`) : undefined,
      status: memberVisualPhase(member, team.snapshot.paused), statusLabel: t(memberPhaseLabelKey(member, team.snapshot.paused)),
      onOpen: () => open(sessionId, teamWorkPanelTab(teamId, { kind: "member", memberSessionId: member.memberSessionId })),
    });
  }
  // A Team reads its own panorama; any other session opens the sub-agent panorama tab, as the Overview page did.
  const openPanorama = () => open(sessionId, teamId
    ? teamWorkPanelTab(teamId, { kind: "panorama" })
    : panoramaWorkPanelTab());
  const locate = (messageId: string) => () => {
    if (visible && useAppStore.getState().activeSessionId === sessionId) {
      void useAppStore.getState().navigateTranscript({ sessionId, messageId, query: "" });
    }
  };
  const copyPath = (path: string) => () => {
    void navigator.clipboard.writeText(path).then(() => showToast(t("chat.copied"), { variant: "success" }))
      .catch(() => showToast(t("chat.copyFailed"), { variant: "error" }));
  };
  const outputRows: ActivityRailItem[] = [
    ...resources.changedFiles.map((item) => ({ ...item, id: `change:${item.id}` })),
    ...resources.attachments.map((item) => ({ ...item, id: `attachment:${item.id}` })),
  ].map((item) => {
    const path = item.path;
    return { ...item, id: item.id, label: item.label, path,
      ...(path ? { onCopyPath: copyPath(path) } : {}),
      ...("messageId" in item && typeof item.messageId === "string" ? { onLocate: locate(item.messageId) } : {}),
      ...(path ? { onOpen: () => open(sessionId, fileWorkPanelTab(path)) } : {}),
    };
  });
  outputRows.push(...planRows.filter((item) => item.onOpen).map(({ content: _content, foldedSummary: _foldedSummary, attentionStatus: _attentionStatus, ...item }) => ({ ...item, path: plans.find((plan) => plan.id === item.id)?.artifact?.relativePath })));
  const outputByPath = new Map<string, ActivityRailItem>();
  for (const item of outputRows) if (!outputByPath.has(item.path ?? item.id)) outputByPath.set(item.path ?? item.id, item);
  const distinctOutputs = [...outputByPath.values()].map((item) => ({ ...item,
    ...(item.path && !item.onCopyPath ? { onCopyPath: copyPath(item.path) } : {}),
  }));
  const recordedSuggestions = useMemo(() => sessionSkillSuggestions(messages).suggestions, [messages]);
  const skillReferences = [
    ...resources.references.skills.map((item) => ({ id: `skill:${item.id}`, label: item.label, kind: "skill" as const })),
    // Servers fold their tools into one row each, so the rows wait for the first read instead of showing tool names and then changing.
    ...(mcpServers.settled ? activityMcpReferences(mcpTools, mcpServers.servers, mcpServers.statuses) : []),
  ];
  const sources: ActivityRailItem[] = [
    ...resources.websites.map((item) => ({ ...item, id: item.id, label: item.domain, detail: [item.label, item.url].join(" · "), onOpen: () => open(sessionId, browserPluginTab(item.url)) })),
  ];
  const revealApproval = (selector: string) => {
    if (!visible || useAppStore.getState().activeSessionId !== sessionId) return;
    useAppStore.getState().returnToLatestTranscript(sessionId);
    requestAnimationFrame(() => {
      if (useAppStore.getState().activeSessionId !== sessionId) return;
      const pane = [...document.querySelectorAll<HTMLElement>(".session-pane")].find((element) => element.dataset.sessionPane === sessionId && element.dataset.visible === "true");
      const card = pane?.querySelector<HTMLElement>(selector);
      card?.scrollIntoView({ block: "center" });
      card?.querySelector<HTMLElement>("button:not([disabled])")?.focus();
    });
  };
  const attentionItems: ActivityAttentionItem[] = [];
  if (permissions.length) attentionItems.push({
    id: "pending-approvals", label: t("panel.activity.attentionApprovals", { count: permissions.length }), group: "approvals",
    onOpen: () => revealApproval(".permission-card"),
  });
  if (pending?.status === "pending") attentionItems.push({ id: `approval:${pending.id}`, label: t("panel.activity.attentionPlanApproval", { title: pending.title }), group: isGoalProposal(pending) ? "goals" : "plans", itemId: pending.id, onOpen: () => revealApproval(".plan-approval-bar") });
  for (const proposal of plans) {
    const state = reportStates[`${sessionId}:${proposal.executionId}`];
    if (proposal.executionId && (state === "failed" || state === "fallback" || state === "blocked")) attentionItems.push({
      id: `report:${proposal.executionId}`, label: t(state === "blocked" ? "goal.blocked.activityTitle" : state === "failed" ? "panel.activity.attentionReportFailed" : "panel.activity.attentionReportFallback", { title: proposal.title }),
      group: "goals", itemId: proposal.id,
      onOpen: () => { if (state === "blocked") revealApproval('[data-testid="goal-blocked-card"]');
        else if (proposal.executionId) open(sessionId, goalReportWorkPanelTab(proposal.executionId, proposal.title)); },
    });
  }
  return <SessionActivityRail sessionId={sessionId} visible={visible} plans={planOnlyRows} goals={goalRows} agents={agents} teamMembers={teamMembers} attentionItems={attentionItems}
    goalsAttentionReady={plans.every((proposal) => (proposal.executionKind ?? proposal.kind) !== "goal" || !proposal.executionId
      || reportStates[`${sessionId}:${proposal.executionId}`] !== undefined)}
    outputs={distinctOutputs} sources={sources} processes={processes.processes} processesLoading={processes.loading}
    processesError={processes.error} onRefreshProcesses={processes.refresh} onOpenProcess={setSelectedProcess} selectedProcessId={selectedProcess}
    showTeamMembers={Boolean(teamId)} teamNotice={team.error ? <div role="alert" className="session-activity-error">
      <p>{t("team.staleData")}: {team.error}</p><Button variant="ghost" size="sm" onClick={() => void team.refresh()}>{t("panel.activity.retry")}</Button>
    </div> : team.loading && !team.snapshot ? <p role="status" className="session-activity-empty">{t("panel.activity.loading")}</p> : undefined}
    agentsNotice={aggregateNotice} resourcesNotice={aggregateNotice}
    pendingNotices={{ activity: Boolean(aggregate.loading && !aggregate.error && !aggregate.snapshot?.limited), team: Boolean(team.loading && !team.snapshot && !team.error) }}
    suggestionsHaveRows={resources.references.skills.length > 0 || mcpTools.length > 0 || recordedSuggestions.length > 0}
    todos={{ count: todoCount, node: <ActivityTodosSection sessionId={sessionId} visible={visible} /> }}
    teamTasks={teamId ? { count: teamTaskCount,
      node: <ActivityTeamTasksSection sessionId={sessionId} teamSessionId={teamId} visible={visible} /> } : undefined}
    onOpenPanorama={subagents.length > 0 ? openPanorama : undefined}
    metadataNotice={metadataError ? `${t("team.staleData")}: ${metadataError}` : undefined}
    environment={workspace.environment} contextUsage={workspace.context} changes={workspace.changes} summary={summary}
    onOpenServerAddress={(url) => open(sessionId, browserPluginTab(url))} onStopServer={(id) => void serverStop.stop(id)} stoppingServers={serverStop.stopping}
    onOpenContext={() => openContextInsights(sessionId, open)} onOpenReview={() => open(sessionId, toolWorkPanelTab("review"))}
    supported={supported} rangeLimited={rangeLimited} groupsRangeLimited={!aggregate.snapshot && rangeLimited} hasMoreBefore={transcript.hasMoreBefore} historyLoading={transcript.loading}
    onLoadEarlier={() => { if (visible && useAppStore.getState().activeSessionId === sessionId) void useAppStore.getState().loadTranscriptPage(sessionId, "before"); }}
    onReturnToLatest={transcript.historical || transcript.hasMoreAfter ? () => useAppStore.getState().returnToLatestTranscript(sessionId) : undefined}
    processDetails={selectedProcess ? <BackgroundProcessDetails key={selectedProcess} sessionId={sessionId} id={selectedProcess}
      visible={visible} onClose={() => setSelectedProcess(null)} /> : null}
    suggestions={<SessionSkillSuggestions sessionId={sessionId} messages={messages} references={skillReferences} onReconnectMcp={reconnectMcp} visible={visible} supported={supported} rangeLimited={rangeLimited} />} />;
}
