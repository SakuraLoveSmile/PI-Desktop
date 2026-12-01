/**
 * Frame entry for the Expert Team fidelity capture (PI-UI-1134, SPEC §11).
 *
 * `scripts/e2e-team-fidelity.mjs` bundles this module with esbuild, injects one
 * frame config into `window.__PI_FIDELITY_CONFIG__`, calls
 * `globalThis.__PI_FIDELITY__.render()`, waits for the `data-ready` marker that
 * render sets and captures the page with Electron `capturePage()`.
 *
 * `FRAMES` is the only copy of the SPEC §11 matrix: the capture script asks the
 * page for the list instead of keeping one of its own, so a new frame is added
 * in exactly one place.
 *
 * STUB: the workbench, activity-rail, chat and member-tab components do not
 * exist yet, so `renderFrame` returns `FidelityPlaceholder`. When they land,
 * replace that one return value with the real component tree and keep the rest
 * of this module: `FRAMES`, the `--font-scale`/`data-theme` application, the
 * `data-ready` contract and the two SPEC §7.1 hooks the script drives
 * (`team-member-row` for hover, `team-attention-more` for the expanded strip).
 */
import { act, useState } from "react";
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { createInstance } from "i18next";
import { I18nextProvider, useTranslation } from "react-i18next";
import { catalogs } from "@pi-desktop/i18n";
import "../../apps/desktop/src/styles/globals.css";
import "../../apps/desktop/src/styles/team-panel.css";
// The rail group is styled by the rail's own stylesheet, which the rail imports; a
// frame that renders the group alone has to import it too.
import "../../apps/desktop/src/features/chat/activity/session-activity-rail.css";
import "../../apps/desktop/src/features/chat/activity/session-activity-sections.css";
import { TeamWorkbench } from "../../apps/desktop/src/components/workpanel/team/TeamWorkbench";
import { TeamReviewView } from "../../apps/desktop/src/components/workpanel/team/TeamReviewView";
import { TeamRailGroup } from "../../apps/desktop/src/components/workpanel/team/TeamRailGroup";
import { TeamMemberTabHeader } from "../../apps/desktop/src/components/workpanel/team/TeamMemberTabHeader";
import { TeamAttentionCard } from "../../apps/desktop/src/features/chat/transcript/TeamAttentionCard";
import { TeamDispatchCard } from "../../apps/desktop/src/features/chat/transcript/TeamDispatchCard";
import { memberFocusTask, memberVisualPhase, projectMemberIdentities } from "../../apps/desktop/src/lib/team-presentation";
import {
  CANVAS_NOW, MODEL_IDS, PROVIDER_NAMES, PROVIDER_IDS, reviewFor, teamSnapshotFor, modelLabelFor, rosterFor,
} from "../../apps/desktop/test/fixtures/team-canvas";

export type FrameState = "run" | "review" | "pause" | "done" | "edge";
export type FrameTheme = "dark" | "light";
/** Which surface a frame shows; each surface has one container width (SPEC §11). */
export type FrameSurface = "panel" | "rail" | "chat" | "member-tab";

export interface FrameConfig {
  /** File-name prefix, `<family>.<state>.<theme>.png` (SPEC §11). */
  family: string;
  surface: FrameSurface;
  state: FrameState;
  theme: FrameTheme;
  /** Container width in CSS px. */
  width: number;
  /** CSS `--font-scale`: 1, or 1.25 for the panel-360-scale125 family. */
  fontScale: number;
  /** The capture script hovers the first member row. */
  hover: boolean;
  /** The capture script expands the attention strip (还有 3 条 → 收起). */
  expand: boolean;
}

export function frameName(config: Pick<FrameConfig, "family" | "state" | "theme">): string {
  return `${config.family}.${config.state}.${config.theme}`;
}

const STATES: FrameState[] = ["run", "review", "pause", "done", "edge"];
const THEMES: FrameTheme[] = ["dark", "light"];

interface FrameRow {
  family: string;
  surface: FrameSurface;
  width: number;
  /** Defaults to every state of STATES. */
  states?: FrameState[];
  /** Defaults to both themes. */
  themes?: FrameTheme[];
  fontScale?: number;
  hover?: boolean;
  expand?: boolean;
}

/** SPEC §11 rows, in the same order as tools/render-targets.mjs. */
const ROWS: FrameRow[] = [
  { family: "panel-360", surface: "panel", width: 360 },
  { family: "panel-360-hover", surface: "panel", width: 360, states: ["run"], hover: true },
  { family: "panel-360-expanded", surface: "panel", width: 360, states: ["edge"], expand: true },
  { family: "panel-414", surface: "panel", width: 414, states: ["run", "review", "pause", "done"] },
  { family: "rail", surface: "rail", width: 264 },
  { family: "chat", surface: "chat", width: 640, states: ["run", "review", "pause", "done"] },
  { family: "panel-360-scale125", surface: "panel", width: 360, fontScale: 1.25, themes: ["dark"], states: ["run", "review", "pause", "done"] },
  { family: "member-tab", surface: "member-tab", width: 360, states: ["run", "pause", "done"] },
];

/** The 50 frames of SPEC §11. */
export const FRAMES: FrameConfig[] = STATES.flatMap((state) =>
  ROWS.flatMap((row) => {
    if (row.states && !row.states.includes(state)) return [];
    return (row.themes ?? THEMES).map((theme): FrameConfig => ({
      family: row.family,
      surface: row.surface,
      state,
      theme,
      width: row.width,
      fontScale: row.fontScale ?? 1,
      hover: row.hover ?? false,
      expand: row.expand ?? false,
    }));
  }),
);

/** Placeholder row counts, so each surface has content taller or shorter than the window. */
const PLACEHOLDER_ROWS: Record<FrameSurface, number> = { panel: 26, rail: 18, chat: 20, "member-tab": 16 };

/**
 * STUB content. It renders the frame name, the container width, the resolved
 * zh-CN copy and the frozen clock, plus the two hooks the capture script drives.
 * Delete this component together with `renderFrame`'s stub branch.
 */
function FidelityPlaceholder({ config }: { config: FrameConfig }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const scale = "var(--font-scale)";
  const rows = PLACEHOLDER_ROWS[config.surface] + (expanded ? 3 : 0);
  return (
    <div
      data-testid="team-fidelity-stub"
      data-fidelity-frame={frameName(config)}
      data-fidelity-surface={config.surface}
      data-fidelity-state={config.state}
      data-fidelity-theme={config.theme}
      style={{
        width: "100%",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: `calc(8px * ${scale})`,
        padding: `calc(12px * ${scale})`,
        background: "var(--ds-bg-primary)",
        color: "var(--ds-text-primary)",
        border: "1px solid var(--ds-border-default)",
        borderRadius: 12,
        fontFamily: "var(--font-sans)",
      }}
    >
      <div style={{ fontSize: `calc(14px * ${scale})`, fontWeight: 600 }}>{frameName(config)}</div>
      <div style={{ fontSize: `calc(12px * ${scale})`, color: "var(--ds-text-secondary)" }}>
        {t("team.title")} · {config.width}px · {config.theme} · --font-scale {config.fontScale}
      </div>
      <div style={{ fontSize: `calc(12px * ${scale})`, color: "var(--ds-text-muted)" }}>
        STUB frame — replace renderFrame with the real component tree · clock {new Date().toISOString()}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: `calc(8px * ${scale})` }}>
        <span style={{ fontSize: `calc(12px * ${scale})`, fontWeight: 500 }}>{t("team.attention.paused")}</span>
        <button
          type="button"
          data-testid="team-attention-more"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          style={{
            fontFamily: "inherit",
            fontSize: `calc(12px * ${scale})`,
            color: "var(--ds-text-secondary)",
            background: "var(--ds-bg-chip)",
            border: "1px solid var(--ds-border-subtle)",
            borderRadius: 8,
            padding: `calc(3px * ${scale}) calc(8px * ${scale})`,
            cursor: "pointer",
          }}
        >
          {expanded ? t("team.attention.less") : t("team.attention.more", { count: 3 })}
        </button>
      </div>
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          data-testid={index === 0 ? "team-member-row" : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            height: `calc(28px * ${scale})`,
            borderBottom: "1px solid var(--ds-border-subtle)",
            fontSize: `calc(12px * ${scale})`,
            color: "var(--ds-text-secondary)",
          }}
        >
          {config.surface} row {index + 1} · {t("team.pausedBadge")}
        </div>
      ))}
    </div>
  );
}

/** The workbench as the Team tab mounts it: the panel shell plus the snapshot. */
function PanelFrame({ config }: { config: FrameConfig }) {
  const snapshot = teamSnapshotFor(config.state);
  const [, rerender] = useState(0);
  return (
    <div className="team-panel team-workbench-panel" style={{ width: config.width, height: "auto", overflow: "visible" }}>
      <TeamWorkbench
        snapshot={snapshot}
        now={CANVAS_NOW}
        refreshFailed={config.state === "edge"}
        resuming={false}
        onResume={() => rerender((value) => value + 1)}
        onRefresh={() => rerender((value) => value + 1)}
        onOpenPanorama={() => {}}
        onOpenTask={() => {}}
        onOpenMember={() => {}}
        onOpenMemberInMain={() => {}}
      />
    </div>
  );
}

/** The frame's Team snapshot, read by the stubbed bridge (the dispatch cards ask for it). */
declare global { var __PI_FIDELITY_SNAPSHOT__: unknown; }

// A frame has no Host: the dispatch card reads its live row through the bridge, so
// the bridge answers with the fixture snapshot and every other channel with null.
(globalThis as unknown as { piDesktop: unknown }).piDesktop = undefined;
(globalThis as unknown as { window: { piDesktop?: unknown } }).window.piDesktop = {
  invoke: async (channel: string) => (channel === "pi-desktop/team/getSnapshot"
    ? { ok: true, data: globalThis.__PI_FIDELITY_SNAPSHOT__ }
    : { ok: true, data: null }),
  on: () => () => undefined,
};

const MODEL_ALIASES: Record<string, string> = Object.fromEntries(
  Object.entries(MODEL_IDS).map(([label, id]) => [id, label]),
);

const REVIEW_PROVIDERS = Object.entries(PROVIDER_NAMES).map(([id, name]) => ({
  id,
  name,
  models: Object.entries(MODEL_IDS)
    .filter(([, modelId]) => PROVIDER_IDS[modelLabelFor(modelId)] === id)
    .map(([label, modelId]) => ({ id: modelId, alias: label })),
}));

/** §4.6: the confirm-the-team view over the fixture review. */
function ReviewFrame({ config }: { config: FrameConfig }) {
  const review = reviewFor("review");
  if (!review) throw new Error("the review fixture is missing");
  return (
    <div className="team-panel team-workbench-panel" style={{ width: config.width, height: "auto", overflow: "visible" }}>
      <TeamReviewView
        members={review.members}
        pending
        reason={review.members.length > 0 ? "存储引擎、并发和测试三块可以并行，需要分工。" : null}
        errors={[]}
        routeError={null}
        saving={false}
        confirming={false}
        cancelling={false}
        blocked={false}
        providers={REVIEW_PROVIDERS}
        thinkingLevelsFor={() => ["omit", "low", "medium", "high"]}
        modelLabel={(_providerId, modelId) => MODEL_ALIASES[modelId] ?? modelId}
        onSelect={() => {}}
        onConfirm={() => {}}
        onCancel={() => {}}
        onOpenPanorama={() => {}}
        onRefresh={() => {}}
      />
    </div>
  );
}

/** §4.7: the merged 专家团 rail group at its 264px width. */
function RailFrame({ config }: { config: FrameConfig }) {
  const snapshot = teamSnapshotFor(config.state);
  return (
    <aside className="session-activity-rail" style={{ width: config.width, padding: "8px 16px 14px" }}>
      <TeamRailGroup
        snapshot={snapshot}
        review={config.state === "review" ? (reviewFor("review") ?? undefined) : undefined}
        now={CANVAS_NOW}
        error={null}
        onRetry={() => {}}
        onOpen={() => {}}
        onViewAll={() => {}}
        onOpenTask={() => {}}
      />
    </aside>
  );
}

/**
 * §4.8: the chat column. Its body is the stand-in SPEC §0 allows (the lead's
 * message and the dispatch cards belong to live data); the attention card and the
 * dispatch glyph are the real components.
 */
function ChatFrame({ config }: { config: FrameConfig }) {
  const { t } = useTranslation();
  const snapshot = teamSnapshotFor(config.state);
  globalThis.__PI_FIDELITY_SNAPSHOT__ = snapshot;
  const review = config.state === "review" ? reviewFor("review") : null;
  const paused = config.state === "pause";
  return (
    <div className="team-fidelity-chat" style={{ width: config.width }}>
      <div className="team-fidelity-chat-body">
        <p className="team-fidelity-chat-message">
          {config.state === "review" ? "存储引擎、并发和测试三块可以并行。我提议组建一个 4 人专家团，确认后开始分工。" : "我把工作拆成 7 项，先派给 3 位专家。"}
        </p>
        <div className="team-fidelity-chat-cards" hidden={config.state === "review"}>
          {[
            { taskId: "task-2", subject: "实现 WAL 与崩溃恢复", status: "in_progress" as const },
            { taskId: "task-3", subject: "编写基准测试", status: "in_progress" as const },
            { taskId: "task-1", subject: "设计存储引擎接口", status: "completed" as const },
          ].map((entry) => (
            <TeamDispatchCard key={entry.taskId} card={{
              teamSessionId: snapshot.teamSessionId,
              taskId: entry.taskId,
              task: { subject: entry.subject, status: entry.status },
              firstCreateMessageId: `fixture-${entry.taskId}`,
            }} />
          ))}
        </div>
        {review ? (
          <TeamAttentionCard view={{ kind: "review", teamSessionId: snapshot.teamSessionId, memberCount: review.members.length }}
            resuming={false} onResume={() => {}} onOpenTeam={() => {}} />
        ) : paused ? (
          <TeamAttentionCard view={{ kind: "paused", teamSessionId: snapshot.teamSessionId, hours: 4, extendHint: true }}
            resuming={false} onResume={() => {}} onOpenTeam={() => {}} />
        ) : null}
      </div>
    </div>
  );
}

/** §4.9: the member tab header over the fixture member 小林. */
function MemberTabFrame({ config }: { config: FrameConfig }) {
  const snapshot = teamSnapshotFor(config.state);
  const members = snapshot.members;
  const member = members.find((candidate) => candidate.name === "lin") ?? members[0];
  const identity = projectMemberIdentities(members, snapshot.paused).find((candidate) => candidate.sessionId === member.memberSessionId);
  const focus = memberFocusTask(member, snapshot.tasks);
  return (
    <section className="team-work-tab" style={{ width: config.width }}>
      <TeamMemberTabHeader
        identity={identity}
        modelLabel={modelLabelFor(member.modelId)}
        providerName={PROVIDER_NAMES[member.providerId ?? "anthropic"]}
        contextKind={member.contextKind}
        phase={memberVisualPhase(member, snapshot.paused)}
        focusSubject={focus?.subject}
        onOpenTask={() => {}}
        onSelectSession={() => {}}
      />
      <div className="team-fidelity-mtab-body">成员会话记录（不变）</div>
    </section>
  );
}

/**
 * React tree of one frame.
 */
export function renderFrame(config: FrameConfig): ReactElement {
  if (config.surface === "panel") return config.state === "review" ? <ReviewFrame config={config} /> : <PanelFrame config={config} />;
  if (config.surface === "rail") return <RailFrame config={config} />;
  if (config.surface === "chat") return <ChatFrame config={config} />;
  return <MemberTabFrame config={config} />;
}

/** Keeps the frame tree, and its state, unmounted between captured frames. */
function FrameMount({ children }: { children: ReactElement }) {
  return children;
}

export interface FrameProbe {
  devicePixelRatio: number;
  reducedMotion: boolean;
  locale: string;
  clock: string;
  theme: string | null;
  fontScale: string;
  tokens: { background: string; text: string };
  utilities: { display: string; alignItems: string };
  translate: string;
  frames: number;
  /** Client rects (CSS px) of the elements SPEC §7.1 pins, for box-level fidelity. */
  boxes: Record<string, { x: number; y: number; w: number; h: number } | null>;
}

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
  var __PI_FIDELITY_CONFIG__: FrameConfig | undefined;
  var __PI_FIDELITY__:
    | {
        frames: FrameConfig[];
        render: () => Promise<{ frame: string; width: number; height: number }>;
        measure: () => number;
        probe: () => FrameProbe;
        boxes: () => FrameProbe["boxes"];
      }
    | undefined;
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// zh-CN is the frame language; SPEC §6 copy is written against it.
const i18n = createInstance();
const i18nReady = i18n.init({
  lng: "zh-CN",
  fallbackLng: "zh-CN",
  resources: { "zh-CN": { translation: catalogs["zh-CN"] } },
});

/* Stand-in body geometry for the chat and member-tab frames (SPEC §0: the chat
   dispatch card body and the member transcript are stand-ins; the card and header
   above are the real components). */
const standInStyle = document.createElement("style");
standInStyle.textContent = `
.team-fidelity-chat-body { padding: 16px 20px; }
.team-fidelity-chat-message { margin: 0; color: var(--ds-text-primary); font-size: var(--text-base); line-height: var(--leading-prose); }
.team-fidelity-chat-cards { display: flex; flex-direction: column; gap: 6px; margin-top: 12px; }
.team-fidelity-dispatch { border: 1px solid var(--ds-border-default); border-radius: var(--radius-sm); padding: 8px 12px; background: var(--ds-tile); font-size: var(--text-sm); line-height: var(--leading-body); }
.team-fidelity-dispatch-row { display: flex; align-items: center; gap: 6px; min-width: 0; }
.team-fidelity-dispatch-row + .team-fidelity-dispatch-row { margin-top: 3px; }
.team-fidelity-dispatch-row > span:last-child { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.team-fidelity-dispatch-identity { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ds-text-secondary); }
.team-fidelity-dispatch-status { flex: none; color: var(--ds-text-secondary); }
.team-fidelity-dispatch-connector { flex: none; width: 1px; height: 12px; margin-left: 7px; background: var(--ds-border-default); }
.team-fidelity-mtab-body { padding: 16px; color: var(--ds-text-muted); font-size: var(--text-sm); }
`;
document.head.append(standInStyle);

document.body.style.margin = "0";
document.body.style.background = "transparent";
const host = document.createElement("div");
host.id = "team-fidelity-root";
document.body.append(host);
const root = createRoot(host);

function nextFrame(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );
}

/** Content height of the frame: the window is sized to it before capture. */
function measure(): number {
  return Math.ceil(Math.max(host.getBoundingClientRect().height, host.scrollHeight));
}

async function render(): Promise<{ frame: string; width: number; height: number }> {
  const config = globalThis.__PI_FIDELITY_CONFIG__;
  if (!config) throw new Error("window.__PI_FIDELITY_CONFIG__ is not set");
  await i18nReady;
  document.documentElement.setAttribute("data-theme", config.theme);
  document.documentElement.style.setProperty("--font-scale", String(config.fontScale));
  document.documentElement.lang = "zh-CN";
  host.removeAttribute("data-ready");
  host.style.width = `${config.width}px`;
  await act(async () => {
    root.render(
      <I18nextProvider i18n={i18n}>
        <FrameMount key={frameName(config)}>{renderFrame(config)}</FrameMount>
      </I18nextProvider>,
    );
  });
  await document.fonts.ready;
  await nextFrame();
  // The dispatch cards read their live row through the bridge; give that read a
  // couple of frames to land before the frame is measured.
  for (let attempt = 0; attempt < 8 && config.surface === "chat" && config.state !== "review"; attempt += 1) {
    if (document.querySelector('[data-testid="team-dispatch-glyph"]')) break;
    await nextFrame();
  }
  host.setAttribute("data-ready", "true");
  return { frame: frameName(config), width: config.width, height: measure() };
}

/** Proof that tokens, utilities, locale, reduced motion and the clock are live. */
function probe(): FrameProbe {
  const computed = getComputedStyle(document.documentElement);
  const sample = document.createElement("div");
  sample.className = "flex items-center";
  document.body.append(sample);
  const sampleStyle = getComputedStyle(sample);
  const utilities = { display: sampleStyle.display, alignItems: sampleStyle.alignItems };
  sample.remove();
  return {
    devicePixelRatio: window.devicePixelRatio,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    locale: i18n.language,
    clock: new Date().toISOString(),
    theme: document.documentElement.getAttribute("data-theme"),
    fontScale: computed.getPropertyValue("--font-scale").trim(),
    tokens: {
      background: computed.getPropertyValue("--ds-bg-primary").trim(),
      text: computed.getPropertyValue("--ds-text-primary").trim(),
    },
    utilities,
    translate: i18n.t("team.title"),
    frames: FRAMES.length,
    boxes: {
      header: rect('[data-testid="team-workbench-header"]'),
      status: rect('[data-testid="team-status-line"]'),
      panorama: rect('[data-testid="team-open-panorama"]'),
      more: rect('[data-testid="team-more-menu"]'),
      attention: rect('[data-testid="team-attention"]'),
      resume: rect('[data-testid="team-attention"] .btn-primary'),
      memberRow: rect('[data-testid="team-member-row"]'),
      phase: rect('[data-testid="team-member-row"] .team-wb-phase'),
      tasksHeading: rect('[data-testid="team-tasks-heading"]'),
      railGroup: rect('[data-activity-group="teamTasks"]'),
      railHeading: rect('[data-activity-group="teamTasks"] .session-activity-heading'),
      railBar: rect('.session-activity-team-bar'),
      railLegend: rect('.session-activity-team-legend'),
      railAvatars: rect('[data-testid="activity-team-avatars"]'),
      railRow: rect('[data-testid="activity-team-task-row"]'),
      railAll: rect('[data-testid="activity-team-view-all"]'),
      railReview: rect('[data-testid="activity-team-review-row"]'),
      rvStrip: rect('[data-testid="team-review-strip"]'),
      rvReason: rect('[data-testid="team-review-reason"]'),
      rvRow: rect('[data-testid="team-review-expert"]'),
      rvFoot: rect('.team-rv-foot'),
      rvHead: rect('.team-rv > .team-wb-section'),
      card: rect('.team-attention-card'),
      chatMessage: rect('.team-fidelity-chat-message'),
      chatCards: rect('.team-fidelity-chat-cards'),
      leadName: rect('[data-testid="team-member-lead"] .team-wb-member-name'),
      memberName: rect('[data-testid="team-member-row"] .team-wb-member-name'),
      mtabHeader: rect('.team-work-tab-header'),
      mtabMeta: rect('[data-testid="team-member-tab-meta"]'),
    },
  };
}

function rect(selector: string) {
  const element = document.querySelector(selector);
  if (!element) return null;
  const box = element.getBoundingClientRect();
  return { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width), h: Math.round(box.height) };
}

globalThis.__PI_FIDELITY__ = { frames: FRAMES, render, measure, probe, boxes: () => probe().boxes };