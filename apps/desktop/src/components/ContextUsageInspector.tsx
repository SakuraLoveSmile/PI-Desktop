import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { composeBreakdown } from "../features/context-insights/composition";
import { useLatestComposition } from "../features/context-insights/use-latest-composition";
import { ComposerMenuHeading } from "../features/chat/composer/ComposerMenuHeading";
import { IconActivity, IconGauge } from "./icons";
import { ContextCompositionSection } from "../features/chat/composer/ContextCompositionSection";
import { openContextInsights } from "../features/context-entry/open-context-insights";
import { portalToBody } from "../lib/portal-visibility";
import { useTranslation } from "react-i18next";
import {
  formatCompactTokenCount,
  type MessageUsage,
  type SessionUsageTotals,
  type UiMessage,
} from "@pi-desktop/shared";
import { useAppStore } from "../stores/app-store";
import { Button, TooltipButton } from "./ui";
import { ContextCompactionAction } from "./ContextCompactionAction";
import { ComposerUsageStats, sessionTokensAria } from "../features/chat/composer/ComposerUsageStats";
import {
  aggregateToolTokenUsage,
  calculateCacheRate,
  calculateContextUsage,
  calculateTokenRate,
  contextCapacityLevel,
  contextOccupancyTokens,
  usageTokenTotal,
  contextUsageView,
  resolveContextUsageDisplay,
  contextUsageLabelKey,
} from "../lib/context-usage";
import {
  placeContextInspector,
  type ContextInspectorPlacement,
} from "../lib/context-inspector-position";

const CONTEXT_RING_RADIUS = 9;
const CONTEXT_RING_CIRCUMFERENCE = 2 * Math.PI * CONTEXT_RING_RADIUS;

/** One provider-usage figure: a muted name and its value, laid out by the popover grid. */
function UsageCell({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <span className="context-inspector-usage-cell" title={title}>
      <span className="context-inspector-usage-name">{label}</span>{" "}
      <span className="context-inspector-usage-figure">{value}</span>
    </span>
  );
}

export function ContextUsageInspector({
  usage,
  turnUsage,
  contextWindow,
  tools,
  responseDurationMs,
  responseOutputTokens,
  responseOutputEstimated = false,
  variant = "ring",
  sessionTotals,
}: {
  usage: MessageUsage;
  turnUsage: MessageUsage;
  contextWindow: number;
  tools: UiMessage[];
  responseDurationMs?: number;
  responseOutputTokens?: number;
  responseOutputEstimated?: boolean;
  variant?: "ring" | "footer";
  /** Footer only: whole-session totals, shown beside the meter and in the popover. */
  sessionTotals?: SessionUsageTotals;
}) {
  const { t } = useTranslation();
  const panelId = useId();
  const sessionId = useAppStore((state) => state.activeSessionId);
  // The transcript shows one row per compaction; the inspector adds what those
  // rows cannot — how much of the model context the newest summary occupies.
  const compaction = useAppStore((state) =>
    state.activeSessionId
      ? state.sessionCompactions[state.activeSessionId]?.at(-1)
      : undefined,
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const openedSessionId = useRef<string | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [popoverPosition, setPopoverPosition] =
    useState<ContextInspectorPlacement | null>(null);
  const context = calculateContextUsage(usage, contextWindow);
  // The display preference flips the leading figure only; capacity colors
  // still follow remaining space so the warning state keeps one meaning.
  const usageDisplay = useAppStore((state) =>
    resolveContextUsageDisplay(state.settings?.contextUsageDisplay),
  );
  const display = contextUsageView(context, usageDisplay);
  const compositionRequest = useLatestComposition(
    sessionId ?? undefined,
    open && variant === "footer",
  );
  const composition = compositionRequest
    ? composeBreakdown(compositionRequest, context.usedRatio)
    : undefined;
  // Context occupancy and provider usage describe the last request. The
  // footer retains the full turn total formerly shown beside the composer.
  const turnTotal = variant === "footer" ? usageTokenTotal(turnUsage) : contextOccupancyTokens(usage);
  const throughput = calculateTokenRate(
    responseOutputTokens ?? turnUsage.outputTokens,
    responseDurationMs,
  );
  const cacheRate = calculateCacheRate(
    usage.inputTokens,
    usage.cacheReadTokens,
  );
  const toolRows = aggregateToolTokenUsage(tools);
  const toolTotal = toolRows.reduce(
    (total, row) => total + row.totalTokens,
    0,
  );
  const level = contextCapacityLevel(context.remainingPercent);
  // One accessible sentence serves both display modes: the localized `state`
  // phrase carries "remaining"/"used", so the key stays literal for the
  // tooltip contract while `percent`/`count` stay numeric.
  const ariaArguments = {
    percent: display.percent,
    count: formatCompactTokenCount(display.tokens),
    state:
      display.display === "used"
        ? t("chat.usageContextAriaUsed")
        : t("chat.usageContextAriaRemaining"),
  };
  // The strip trigger prints the session total beside the percentage; its name
  // stays the context sentence and a hidden note carries the total, since a
  // label overrides the visible text.
  const sessionNoteId = `${panelId}-session`;

  const closeInspector = useCallback(() => {
    setOpen(false);
    setPopoverPosition(null);
  }, []);

  // The panel is click-toggled rather than hover-opened: reading the token
  // breakdown takes long enough that a pointer leaving the trigger should not
  // dismiss it.
  const toggleInspector = useCallback(() => {
    if (!open && variant === "footer") {
      openedSessionId.current = useAppStore.getState().activeSessionId;
    }
    setOpen((previous) => {
      if (previous) setPopoverPosition(null);
      return !previous;
    });
  }, [open, variant]);

  useEffect(() => {
    if (variant === "footer" && sessionId !== openedSessionId.current) {
      closeInspector();
    }
  }, [closeInspector, sessionId, variant]);

  const updatePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    const popover = popoverRef.current;
    if (!trigger || !popover) return;

    const triggerRect = trigger.getBoundingClientRect();
    const triggerVisible =
      triggerRect.bottom > 0 && triggerRect.top < window.innerHeight;
    if (!triggerVisible) {
      setOpen(false);
      setPopoverPosition(null);
      return;
    }
    const popoverRect = popover.getBoundingClientRect();
    // The footer belongs to the reading column, which ends before the activity
    // rail. Ring consumers retain the conversation-pane clamp (D357).
    const mainPaneRect = trigger.closest(".main-pane")?.getBoundingClientRect();
    const paneRect = variant === "footer"
      ? trigger.closest(".composer-stack")?.getBoundingClientRect() ?? mainPaneRect
      : mainPaneRect;
    const placement = placeContextInspector({
      trigger: {
        left: variant === "footer"
          ? triggerRect.right - popoverRect.width
          : triggerRect.left,
        top: triggerRect.top,
        bottom: triggerRect.bottom,
      },
      popover: { width: popoverRect.width, height: popoverRect.height },
      margin: variant === "footer" && paneRect ? 0 : undefined,
      gap: variant === "footer" ? 6 : undefined,
      pane: paneRect ? { left: paneRect.left, right: paneRect.right } : null,
      viewport: { width: window.innerWidth, height: window.innerHeight },
    });
    if (!placement) {
      setOpen(false);
      setPopoverPosition(null);
      return;
    }

    setPopoverPosition((previous) =>
      previous?.top === placement.top &&
      previous.left === placement.left &&
      previous.maxWidth === placement.maxWidth
        ? previous
        : placement,
    );
  }, [variant]);

  useLayoutEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(updatePopoverPosition);
    return () => window.cancelAnimationFrame(frame);
  }, [
    compaction,
    composition?.totalEstimate,
    context.usedTokens,
    contextWindow,
    open,
    toolRows.length,
    toolTotal,
    turnTotal,
    throughput,
    updatePopoverPosition,
  ]);

  useEffect(() => {
    if (!open) return;
    const handleViewportChange = () => updatePopoverPosition();
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open, updatePopoverPosition]);

  useEffect(() => {
    if (!open || !popoverRef.current || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(updatePopoverPosition);
    observer.observe(popoverRef.current);
    return () => observer.disconnect();
  }, [open, updatePopoverPosition]);

  // Sidebar toggle/resize, work-panel open/resize, and the panel's entrance
  // animation all move the pane's right edge without emitting a window resize
  // or a scroll event (#246). A stale clamp would leave part of the popover
  // under the panel's native surfaces, so the open popover observes the pane
  // and re-runs placement whenever its box changes.
  useEffect(() => {
    if (!open || typeof ResizeObserver === "undefined") return;
    const pane = triggerRef.current?.closest(".main-pane");
    const observer = new ResizeObserver(updatePopoverPosition);
    if (pane) observer.observe(pane);
    const composer = variant === "footer"
      ? triggerRef.current?.closest(".composer-stack")
      : null;
    if (composer) observer.observe(composer);
    return () => observer.disconnect();
  }, [open, updatePopoverPosition, variant]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      closeInspector();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      closeInspector();
      triggerRef.current?.focus();
    };
    window.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeInspector, open]);

  const popover = open ? (
    <div
      ref={popoverRef}
      className={`context-inspector-popover${popoverPosition ? " is-open" : ""}`}
      id={panelId}
      role="dialog"
      aria-label={t("chat.usageContextLabel")}
      data-variant={variant}
      style={
        popoverPosition
          ? {
              top: `${popoverPosition.top}px`,
              left: `${popoverPosition.left}px`,
              maxWidth: `${popoverPosition.maxWidth}px`,
            }
          : undefined
      }
    >
      {variant === "footer" && <ComposerMenuHeading icon={<IconGauge size={16} aria-hidden />} title={t("chat.usageMenuTitle")} onClose={closeInspector} />}
      {variant === "footer" ? (
        <div className="context-inspector-heading">
          <span>{t(display.display === "used" ? "chat.usageContextWindow" : "chat.usageContextRemainingLabel")}</span>
          <strong>{display.percent}%</strong>
        </div>
      ) : (
        <div className="context-inspector-heading">
          <strong className="context-inspector-heading-value">
            {display.display === "used"
              ? t("chat.usageContextSpent", {
                  count: formatCompactTokenCount(display.tokens),
                })
              : t("chat.usageContextLeft", {
                  count: formatCompactTokenCount(display.tokens),
                })}
          </strong>
          <strong className="context-inspector-heading-percent">
            {display.percent}%
          </strong>
        </div>
      )}
      {variant === "footer" ? null : (
        <div className="context-inspector-window">
          <span>{t("chat.usageContextWindow")}</span>
          <strong>
            {t("chat.usageContextTokens", {
              used: formatCompactTokenCount(context.usedTokens),
              window: formatCompactTokenCount(contextWindow),
            })}
          </strong>
          <span className="context-inspector-window-percent">
            {context.usedPercent}%
          </span>
        </div>
      )}
      {variant === "footer" ? (
        composition ? (
          <ContextCompositionSection
            composition={composition}
            usedPercent={context.usedPercent}
            meterLabel={t("chat.usageContextAria", {
              percent: context.usedPercent,
              count: formatCompactTokenCount(context.usedTokens),
              state: t("chat.usageContextAriaUsed"),
            })}
          />
        ) : (
          <span
            className="context-inspector-occupancy-track"
            role="progressbar"
            aria-label={t("chat.usageContextAria", {
              percent: context.usedPercent,
              count: formatCompactTokenCount(context.usedTokens),
              state: t("chat.usageContextAriaUsed"),
            })}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={context.usedPercent}
          >
            <span
              className="context-inspector-occupancy-fill"
              style={{ width: `${context.usedRatio * 100}%` }}
            />
          </span>
        )
      ) : null}
      {variant === "footer" && <>
        <div className="context-inspector-capacity">
          <span>{t("chat.usageCapacityLabel")}</span>
          <strong>{formatCompactTokenCount(context.usedTokens)} / {formatCompactTokenCount(contextWindow)}</strong>
        </div>
        <span className="context-inspector-label">{t("chat.usageLastRequest")}</span>
      </>}
      <div className="context-inspector-kpis">
        <div>
          <span>{t("chat.usageTurnTotal")}</span>
          <strong>{variant === "footer" && turnTotal <= 0 ? t("chat.usageThroughputUnavailable") : formatCompactTokenCount(turnTotal)}</strong>
        </div>
        <div>
          <span>{t("chat.usageThroughputLabel")}</span>
          <strong>
            {throughput === undefined
              ? t("chat.usageThroughputUnavailable")
              : t(
                  responseOutputEstimated
                    ? "chat.usageThroughputEstimated"
                    : "chat.usageThroughput",
                  {
                    count: formatCompactTokenCount(throughput),
                  },
                )}
          </strong>
        </div>
      </div>
      <div className="context-inspector-summary">
        <div className="context-inspector-summary-row">
          {variant !== "footer" && <strong>{t("chat.usageProviderUsage")}</strong>}
          <span className="context-inspector-summary-values context-inspector-usage-grid">
            <UsageCell label={t("chat.usageInput")} value={formatCompactTokenCount(usage.inputTokens)} />
            <UsageCell label={t("chat.usageOutput")} value={formatCompactTokenCount(usage.outputTokens)} />
            {usage.cacheReadTokens !== undefined ? (
              <UsageCell label={t("chat.usageCacheRead")} value={formatCompactTokenCount(usage.cacheReadTokens)} />
            ) : null}
            {cacheRate !== undefined ? (
              <UsageCell label={t("chat.usageCacheRate")} value={`${cacheRate}%`} />
            ) : variant === "footer" ? (
              <UsageCell
                label={t("chat.usageCacheRate")}
                value={t("chat.usageThroughputUnavailable")}
                title={t("chat.usageCacheRateUnavailableLabel")}
              />
            ) : null}
            {usage.cacheWriteTokens !== undefined ? (
              <UsageCell label={t("chat.usageCacheWrite")} value={formatCompactTokenCount(usage.cacheWriteTokens)} />
            ) : null}
            {usage.reasoningTokens !== undefined ? (
              <UsageCell label={t("chat.usageReasoning")} value={formatCompactTokenCount(usage.reasoningTokens)} />
            ) : null}
          </span>
        </div>
        {(variant !== "footer" || toolRows.length > 0) && <div className="context-inspector-summary-row">
          <strong>{t("chat.usageTools")}</strong>
          <span className="context-inspector-summary-values">
            {toolRows.length > 0
              ? t("chat.usageToolsSummary", {
                  count: toolRows.length,
                  calls: tools.length,
                  tokens: formatCompactTokenCount(toolTotal),
                })
              : t("chat.usageNoTools")}
          </span>
        </div>}
      </div>
      {variant === "footer" && <ComposerUsageStats totals={sessionTotals} />}
      {compaction ? (
        <div className="context-inspector-compaction">
          <span>
            {t("chat.usageCompaction", { times: compaction.generation })}
          </span>
          <strong title={compaction.summarized && !compaction.fallback && compaction.summary?.trim() ? compaction.summary : undefined}>~{formatCompactTokenCount(compaction.summaryTokens)}</strong>
        </div>
      ) : null}
      <div className="context-inspector-actions">
        <Button onClick={() => {
          const store = useAppStore.getState();
          if (store.activeSessionId) {
            openContextInsights(store.activeSessionId, store.openWorkPanelTabForSession);
            closeInspector();
          }
        }}>{variant === "footer" && <IconActivity size={15} aria-hidden />}{t("contextInsights.openDashboard")}</Button>
        {variant === "footer" ? (
          <ContextCompactionAction
            sessionId={openedSessionId.current}
            hasUsage={context.usedTokens > 0}
            onStarted={closeInspector}
          />
        ) : null}
      </div>
    </div>
  ) : null;

  if (variant === "footer") {
    return (
      <div
        className="composer-usage-item composer-usage-context"
        data-level={level}
        data-open={open ? "true" : "false"}
      >
        <TooltipButton
          ref={triggerRef}
          type="button"
          className="composer-usage-btn composer-usage-context-btn"
          tooltip={t("chat.usageContextAria", ariaArguments)}
          ariaLabel={t("chat.usageContextAria", ariaArguments)}
          aria-describedby={sessionTotals ? sessionNoteId : undefined}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={toggleInspector}
        >
          <span
            className="composer-usage-context-meter"
            role="progressbar"
            aria-label={t("chat.usageContextAria", ariaArguments)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={display.percent}
          >
            <svg className="context-inspector-ring" viewBox="0 0 24 24" aria-hidden="true">
              <circle
                className="context-inspector-ring-track"
                cx="12"
                cy="12"
                r={CONTEXT_RING_RADIUS}
              />
              <circle
                className="context-inspector-ring-progress"
                cx="12"
                cy="12"
                r={CONTEXT_RING_RADIUS}
                strokeDasharray={CONTEXT_RING_CIRCUMFERENCE}
                strokeDashoffset={
                  CONTEXT_RING_CIRCUMFERENCE * (1 - display.ratio)
                }
              />
            </svg>
          </span>
          <span className="composer-usage-label">{t(contextUsageLabelKey(display.display))}</span>
          <span className="composer-usage-value">
            {display.percent}%
          </span>
          {sessionTotals ? (
            <>
              <span className="composer-usage-sep" aria-hidden="true">·</span>
              <span className="composer-usage-session">
                {t("chat.usageSessionTokens", { count: formatCompactTokenCount(sessionTotals.totalTokens) })}
              </span>
            </>
          ) : null}
        </TooltipButton>
        {sessionTotals ? (
          <span id={sessionNoteId} hidden>
            {sessionTokensAria(t, sessionTotals)}
          </span>
        ) : null}
        {popover && typeof document !== "undefined"
          ? portalToBody(popover)
          : null}
      </div>
    );
  }

  return (
    <div
      className="context-inspector"
      data-level={level}
      data-open={open ? "true" : "false"}
    >
      <TooltipButton
        ref={triggerRef}
        type="button"
        className="context-inspector-trigger"
        tooltip={t("chat.usageContextAria", ariaArguments)}
        ariaLabel={t("chat.usageContextAria", ariaArguments)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={toggleInspector}
      >
        <svg
          className="context-inspector-ring"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            className="context-inspector-ring-track"
            cx="12"
            cy="12"
            r={CONTEXT_RING_RADIUS}
          />
          <circle
            className="context-inspector-ring-progress"
            cx="12"
            cy="12"
            r={CONTEXT_RING_RADIUS}
            strokeDasharray={CONTEXT_RING_CIRCUMFERENCE}
            strokeDashoffset={
              CONTEXT_RING_CIRCUMFERENCE * (1 - display.ratio)
            }
          />
        </svg>
        <span className="context-inspector-ring-value">
          {display.percent}%
        </span>
      </TooltipButton>
      {popover && typeof document !== "undefined"
        ? portalToBody(popover)
        : null}
    </div>
  );
}
