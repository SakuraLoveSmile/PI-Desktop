/**
 * The design fixture as Team Host records: every frame state in
 * docs/design/expert-team/2026-12-01/fixtures/canvas-data.json, shaped like the
 * snapshot and launch review the Host hands the renderer. Tests and the
 * fidelity capture share this one builder, so a frame and its assertion read the
 * same data.
 */
import canvasData from "../../../../docs/design/expert-team/2026-12-01/fixtures/canvas-data.json";
import type {
  SessionThinkingLevel,
  TeamExecutionDecision,
  TeamLaunchReview,
  TeamMemberPhase,
  TeamMemberRecord,
  TeamSnapshot,
  TeamTaskRecord,
} from "@pi-desktop/shared";

export type CanvasState = "run" | "review" | "pause" | "done" | "edge";
export const TEAM_ID = "team-canvas";
/** SPEC §11 freezes the clock so the member clocks read 12:04, 04:31, 31:07 and 02:40. */
export const CANVAS_NOW = Date.parse("2026-12-01T04:00:00.000Z");
const HOUR = 3_600_000;

type Expert = {
  role: "planner" | "executor" | "researcher" | "reviewer" | "collaborator";
  name: string;
  duty: string;
  reused: boolean;
  model: string;
  context: "fresh" | "fork";
};

type TaskSpec = { n: number; subject: string; status: string; owner: string | null; blockedBy: number[] };

export const MODEL_IDS: Record<string, string> = {
  "Claude Sonnet 4.5": "claude-sonnet-4-5",
  "Claude Opus 4.1": "claude-opus-4-1",
  "GPT-5": "gpt-5",
};
export const PROVIDER_IDS: Record<string, string> = {
  "Claude Sonnet 4.5": "anthropic",
  "Claude Opus 4.1": "anthropic",
  "GPT-5": "openai",
};
export const PROVIDER_NAMES: Record<string, string> = { anthropic: "Anthropic", openai: "OpenAI" };
export const THINKING_LEVELS: Record<string, SessionThinkingLevel> = { 中: "medium", 高: "high", 低: "low" };

const state = (name: CanvasState) => canvasData.states[name] as Record<string, any>;

/** The roster of a state, with the experts that state adds. */
export function expertsFor(name: CanvasState): Record<string, Expert> {
  return { ...(canvasData.experts as Record<string, Expert>), ...(state(name).extraExperts ?? {}) };
}

export function rosterFor(name: CanvasState): string[] {
  return (state(name).roster as string[] | undefined) ?? (canvasData.roster as string[]);
}

export function tasksFor(name: CanvasState): TaskSpec[] {
  const own = state(name).tasks as TaskSpec[] | undefined;
  if (own) return own.map((task) => ({ ...task }));
  return (canvasData.tasks as TaskSpec[]).map((task) => {
    if (!state(name).allTasksCompleted) return { ...task };
    return { ...task, status: "completed", blockedBy: [], owner: task.owner ?? state(name).unownedTaskOwner };
  });
}

const phaseOf = (name: CanvasState, key: string): TeamMemberPhase => (state(name).members?.[key]?.phase ?? "idle") as TeamMemberPhase;
const elapsedSeconds = (name: CanvasState, key: string): number => {
  const clock = state(name).members?.[key]?.elapsed as string | undefined;
  if (!clock) return 0;
  const [minutes, seconds] = clock.split(":").map(Number);
  return minutes * 60 + seconds;
};

const iso = (offsetMinutes: number) => new Date(Date.UTC(2026, 11, 1, 0, offsetMinutes)).toISOString();

export function membersFor(name: CanvasState, now = CANVAS_NOW): TeamMemberRecord[] {
  const experts = expertsFor(name);
  return rosterFor(name).map((key, index) => {
    const expert = experts[key];
    const phase = phaseOf(name, key);
    const elapsed = elapsedSeconds(name, key);
    return {
      teamSessionId: TEAM_ID,
      memberSessionId: `member-${key}`,
      name: key,
      description: expert.duty,
      contextKind: expert.context,
      phase,
      modelId: MODEL_IDS[expert.model] ?? expert.model,
      providerId: PROVIDER_IDS[expert.model] ?? "anthropic",
      presentation: { role: expert.role, displayName: expert.name },
      createdAt: iso(index),
      updatedAt: phase === "running" && elapsed > 0 ? new Date(now - elapsed * 1000).toISOString() : iso(index + 30),
    };
  });
}

export function tasksForSnapshot(name: CanvasState): { tasks: TeamTaskRecord[]; readiness: TeamSnapshot["readiness"] } {
  const specs = tasksFor(name);
  const tasks: TeamTaskRecord[] = specs.map((spec) => ({
    teamSessionId: TEAM_ID,
    taskId: `task-${spec.n}`,
    revision: 1,
    subject: spec.subject,
    status: (spec.status === "blocked" ? "pending" : spec.status) as TeamTaskRecord["status"],
    ownerSessionId: spec.owner ? `member-${spec.owner}` : null,
    ownerMemberName: spec.owner ?? null,
    blockedBy: spec.blockedBy.map((n) => `task-${n}`),
    writeScopes: [],
    deleted: false,
    createdAt: iso(spec.n),
    updatedAt: iso(spec.n + 60),
  }));
  const readiness = specs.map((spec) => ({
    taskId: `task-${spec.n}`,
    isReady: spec.blockedBy.length === 0,
    unresolvedBlockedBy: spec.blockedBy.map((n) => `task-${n}`),
  }));
  return { tasks, readiness };
}

const limitsFor = (name: CanvasState) => {
  const spec = state(name);
  if (name === "review") return undefined;
  const hardMs = (canvasData.runLimits.hardH as number) * HOUR;
  const softMs = (canvasData.runLimits.softH as number) * HOUR;
  const elapsedMs = Math.round((spec.elapsedH as number) * HOUR);
  return {
    enabled: true,
    softMs,
    hardMs,
    runId: `run-${name}`,
    startedAt: CANVAS_NOW - elapsedMs,
    elapsedMs,
    softMessageId: spec.softReached ? "soft-notice" : null,
    hardReachedAt: spec.hardReached ? CANVAS_NOW : null,
  };
};

const leadPhaseFor = (name: CanvasState): TeamMemberPhase => {
  if (name === "done") return "completed";
  return "idle";
};

export function decisionFor(name: CanvasState): TeamExecutionDecision {
  const reason = name === "review" ? (state(name).reason as string) : (canvasData.leadMessages.other as string);
  return {
    schemaVersion: 1,
    teamSessionId: TEAM_ID,
    leadTurnId: "turn-1",
    strategy: "delegate",
    reason,
    updatedAt: iso(0),
    taskIds: tasksFor(name).map((task) => `task-${task.n}`),
    memberSessionIds: rosterFor(name).map((key) => `member-${key}`),
    messageIds: [],
  };
}

export function reviewFor(name: CanvasState): TeamLaunchReview | null {
  if (name !== "review") return null;
  const routes = state(name).routes as Record<string, [string, string]>;
  const experts = expertsFor(name);
  return {
    schemaVersion: 1,
    reviewId: "review-canvas",
    teamSessionId: TEAM_ID,
    leadTurnId: "turn-1",
    revision: 1,
    status: "pending",
    launchPolicy: "user_confirmed",
    strategy: "delegate",
    members: rosterFor(name).map((key) => {
      const expert = experts[key];
      const [model, thinking] = routes[key];
      return {
        name: key,
        presentation: { role: expert.role, displayName: expert.name },
        description: expert.duty,
        contextKind: expert.context,
        ...(expert.reused ? { memberSessionId: `member-${key}` } : {}),
        selection: {
          providerId: PROVIDER_IDS[model] ?? "anthropic",
          modelId: MODEL_IDS[model] ?? model,
          thinkingLevel: THINKING_LEVELS[thinking] ?? "medium",
        },
      };
    }),
  };
}

/** The provider/model display name a member record carries, as the canvas fixture names it. */
export function modelLabelFor(modelId: string | undefined): string {
  const match = Object.entries(MODEL_IDS).find(([, id]) => id === modelId);
  return match ? match[0] : (modelId ?? "");
}

/** Both the snapshot and its pending review, the way the panel receives them. */
export function teamSnapshotFor(name: CanvasState): TeamSnapshot {
  const { tasks, readiness } = tasksForSnapshot(name);
  const spec = state(name);
  return {
    ...(limitsFor(name) ? { runLimits: limitsFor(name) } : {}),
    teamSessionId: TEAM_ID,
    revision: 7,
    paused: Boolean(spec.paused),
    members: membersFor(name),
    tasks,
    readiness,
    scopeOverlaps: (canvasData.overlaps as number[][]).map(([a, b]) => ({
      scope: "src/storage", taskIds: [`task-${a}`, `task-${b}`],
    })),
    leadPhase: leadPhaseFor(name),
    queuedMessageCount: 0,
    review: reviewFor(name),
    decision: decisionFor(name),
  };
}

/** A cancelled task drawer for the stress state, appended where a frame needs it. */
export function extraTask(name: CanvasState, spec: TaskSpec) {
  return spec;
}
