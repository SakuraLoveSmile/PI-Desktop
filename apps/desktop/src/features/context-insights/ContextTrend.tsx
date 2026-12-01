import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { ContextInsightsEvent, ContextInsightsRequest } from "@pi-desktop/shared";
import {
  IconCpu,
  IconPlus,
  IconScissors,
  IconShrink,
} from "../../components/icons";
import { Button, SegmentedControl } from "../../components/ui";
import { formatTokenDelta, formatTokens } from "./format";
import { categories, trendRequests } from "./model";
import { trendScale } from "./panel-model";
import type { ContextInsightsPreferences } from "./preferences";

export function ContextEventIcon({ type, size = 12 }: { type: ContextInsightsEvent["type"]; size?: number }) {
  if (type === "compaction") return <IconShrink size={size} />;
  if (type === "prune") return <IconScissors size={size} />;
  if (type === "model") return <IconCpu size={size} />;
  if (type === "injection") return <IconPlus size={size} />;
  return <span className="ci-mode-mark" aria-hidden="true">•</span>;
}

function SmallSegment<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <SegmentedControl
      className="ci-seg-sm"
      label={label}
      value={value}
      options={options}
      onChange={onChange}
    />
  );
}

export function ContextTrend({
  requests,
  events,
  contextWindow,
  preferences,
  onPreferences,
  pinnedId,
  onPin,
  onPreview,
}: {
  requests: ContextInsightsRequest[];
  events: ContextInsightsEvent[];
  contextWindow: number;
  preferences: ContextInsightsPreferences;
  onPreferences: (patch: Partial<ContextInsightsPreferences>) => void;
  pinnedId: string | null;
  onPin: (id: string | null) => void;
  onPreview: (id: string | null) => void;
}) {
  const { t } = useTranslation();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const visible = trendRequests(requests, preferences.granularity);
  const heights = visible.map((request, index) =>
    preferences.measure === "delta"
      ? request.estimatedTokens - (visible[index - 1]?.estimatedTokens ?? 0)
      : request.estimatedTokens,
  );
  const max = trendScale(heights, contextWindow, preferences.measure);
  const labelEvery = Math.max(1, Math.ceil(visible.length / 8));
  const preview = (id: string | null) => {
    setHoveredId(id);
    onPreview(id);
  };
  return (
    <section className="ci-sec ci-trend">
      <div className="ci-sec-head">
        <h3>{t("contextInsights.trend")}</h3>
        <div className="ci-sec-actions">
          <SmallSegment
            label={t("contextInsights.granularity")}
            value={preferences.granularity}
            onChange={(granularity) => onPreferences({ granularity })}
            options={[
              { value: "step", label: t("contextInsights.step") },
              { value: "turn", label: t("contextInsights.turn") },
            ]}
          />
          <SmallSegment
            label={t("contextInsights.measure")}
            value={preferences.measure}
            onChange={(measure) => onPreferences({ measure })}
            options={[
              { value: "total", label: t("contextInsights.total") },
              { value: "delta", label: t("contextInsights.delta") },
            ]}
          />
        </div>
      </div>
      <div className="ci-chart-scroll" onPointerLeave={() => preview(null)}>
        <div className={`ci-trend-bars ${preferences.measure === "delta" ? "ci-delta" : ""}`}>
          {preferences.measure === "total" && contextWindow > 0 && (
            <div className="ci-window-line">
              <span>{t("contextInsights.windowLabel", { tokens: formatTokens(contextWindow) })}</span>
            </div>
          )}
          {preferences.measure === "delta" && <div className="ci-zero-line" />}
          {visible.map((request, index) => {
            const value = heights[index];
            const event = events.find(
              (candidate) =>
                candidate.requestId === request.id ||
                (candidate.at >= (visible[index - 1]?.startedAt ?? 0) &&
                  candidate.at <= request.startedAt),
            );
            const active = (hoveredId ?? pinnedId) === request.id;
            return (
              <div key={request.id} className="ci-trend-column">
                <Button
                  className={`ci-trend-bar ${value < 0 ? "ci-negative" : ""}`}
                  variant="ghost"
                  aria-label={t("contextInsights.pin", { step: request.step })}
                  aria-pressed={pinnedId === request.id}
                  data-active={active}
                  onPointerEnter={() => preview(request.id)}
                  onFocus={() => preview(request.id)}
                  onBlur={() => preview(null)}
                  onClick={() => {
                    onPin(pinnedId === request.id ? null : request.id);
                    onPreview(null);
                  }}
                  style={{ height: `${Math.max(2, (100 * Math.abs(value)) / Math.max(1, max))}%` }}
                  title={`${t("contextInsights.step")} ${request.step}: ${formatTokenDelta(value)}`}
                >
                  {preferences.measure === "total" && (
                    <span className="ci-trend-stack" aria-hidden="true">
                      {categories.map((category) => {
                        const tokens = request.entries
                          .filter((entry) => entry.category === category)
                          .reduce((sum, entry) => sum + entry.estimatedTokens, 0);
                        return tokens > 0 ? (
                          <span key={category} data-category={category} style={{ flexGrow: tokens }} />
                        ) : null;
                      })}
                    </span>
                  )}
                  {event && (
                    <span
                      className="ci-event-mark"
                      aria-hidden="true"
                      title={`${t(`contextInsights.${event.type}`)} · ${event.label}`}
                    >
                      <ContextEventIcon type={event.type} />
                    </span>
                  )}
                </Button>
              </div>
            );
          })}
        </div>
        <div className="ci-trend-x" aria-hidden="true">
          {visible.map((request, index) => (
            <span key={request.id}>
              {index % labelEvery === 0 || index === visible.length - 1 ? request.step : ""}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
