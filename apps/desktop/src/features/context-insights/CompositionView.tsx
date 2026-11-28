import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type {
  ContextInsightsEvent,
  ContextInsightsRequest,
  ContextInsightsSnapshot,
} from "@pi-desktop/shared";
import { IconInfo } from "../../components/icons";
import { ContextTrend } from "./ContextTrend";
import { formatDuration, formatMoney, formatPercent, formatTokenDelta, formatTokens } from "./format";
import { count, requestActual } from "./model";
import { compositionRows, occupancy, sessionTotals } from "./panel-model";
import type { ContextInsightsPreferences } from "./preferences";

function Notice({ children }: { children: ReactNode }) {
  return <p className="ci-notice"><IconInfo size={12} />{children}</p>;
}

export function CompositionView({
  request,
  requests,
  baselineRequest,
  events,
  snapshot,
  preferences,
  onPreferences,
  pinnedId,
  onPin,
  onPreview,
}: {
  request: ContextInsightsRequest;
  requests: ContextInsightsRequest[];
  baselineRequest?: ContextInsightsRequest;
  events: ContextInsightsEvent[];
  snapshot: ContextInsightsSnapshot;
  preferences: ContextInsightsPreferences;
  onPreferences: (patch: Partial<ContextInsightsPreferences>) => void;
  pinnedId: string | null;
  onPin: (id: string | null) => void;
  onPreview: (id: string | null) => void;
}) {
  const { t } = useTranslation();
  const [moreMetrics, setMoreMetrics] = useState(false);
  const current = occupancy(request);
  const rows = compositionRows(request, baselineRequest);
  const totals = sessionTotals(requests);
  const hasUsage = requests.some((item) => item.usage !== undefined);
  const hasCacheRead = requests.some((item) => item.usage?.cacheReadTokens !== undefined);
  const hasCacheWrite = requests.some((item) => item.usage?.cacheWriteTokens !== undefined);
  const hasReasoning = requests.some((item) => item.usage?.reasoningTokens !== undefined);
  const reported = current.source === "actual";
  const hasWindow = current.ratio !== undefined;
  const omitted =
    (request.omittedEntries !== undefined && request.omittedEntries > 0) ||
    request.entries.some((entry) => entry.contentOmitted) ||
    request.providerPayload?.contentOmitted;
  return (
    <>
      <section className="ci-sec ci-occupancy">
        <div className="ci-sec-head"><h3>{t("contextInsights.contextInUse")}</h3></div>
        <div className="ci-hero">
          <strong>{formatTokens(current.tokens)}</strong>
          {hasWindow && (
            <span>
              / {formatTokens(request.contextWindow)} · {formatPercent(current.ratio)}
            </span>
          )}
          <span className="ci-pill" data-source={current.source}>
            <i />{t(reported ? "contextInsights.badgeReported" : "contextInsights.badgeEstimated")}
          </span>
        </div>
        <div
          className="ci-occupancy-bar"
          role="img"
          aria-label={t("contextInsights.composition")}
        >
          <div
            className="ci-occupancy-fill"
            style={{ width: `${Math.min(100, Math.max(0, (current.ratio ?? 1) * 100))}%` }}
          >
            {rows.map((row) => (
              <span key={row.category} data-category={row.category} style={{ flexGrow: row.share }} />
            ))}
          </div>
        </div>
        {(hasWindow || reported) && (
          <div className="ci-occupancy-meta">
            {hasWindow && t("contextInsights.remainingTokens", {
              tokens: formatTokens(Math.max(0, request.contextWindow - current.tokens)),
            })}
            {hasWindow && reported && " · "}
            {reported && t("contextInsights.runtimeEstimate", { tokens: formatTokens(request.estimatedTokens) })}
          </div>
        )}
        <div className="ci-cats">
          {rows.map((row) => (
            <div key={row.category} className="ci-cat-row">
              <i data-category={row.category} />
              <span>{t(`contextInsights.${row.category}`)}</span>
              <span>≈{formatTokens(row.tokens)}</span>
              <span>{formatPercent(row.share)}</span>
              <span>{row.delta === undefined ? "" : formatTokenDelta(row.delta)}</span>
            </div>
          ))}
        </div>
        {!reported && <Notice>{t("contextInsights.noActual")}</Notice>}
        {(request.contentTruncated || request.entries.some((entry) => entry.truncated)) && (
          <Notice>{t("contextInsights.truncated")}</Notice>
        )}
        {omitted && <Notice>{t("contextInsights.omitted")}</Notice>}
        {snapshot.retention.droppedRequests > 0 && (
          <Notice>{t("contextInsights.noticeDropped", { count: count(snapshot.retention.droppedRequests) })}</Notice>
        )}
        {request.entries.some((entry) => entry.historical) && (
          <Notice>{t("contextInsights.historical")}</Notice>
        )}
      </section>
      <ContextTrend
        requests={requests}
        events={events}
        contextWindow={request.contextWindow}
        preferences={preferences}
        onPreferences={onPreferences}
        pinnedId={pinnedId}
        onPin={onPin}
        onPreview={onPreview}
      />
      <section className="ci-sec">
        <div className="ci-sec-head"><h3>{t("contextInsights.thisRequest")}</h3></div>
        <dl className="ci-facts">
          <div><dt>{t("contextInsights.input")}</dt><dd>{formatTokens(requestActual(request.usage))}</dd></div>
          <div><dt>{t("contextInsights.cacheRead")}</dt><dd>{formatTokens(request.usage?.cacheReadTokens)}</dd></div>
          <div><dt>{t("contextInsights.output")}</dt><dd>{formatTokens(request.usage?.outputTokens)}</dd></div>
          <div><dt>{t("contextInsights.requestDuration")}</dt><dd>{formatDuration(request.durationMs, t)}</dd></div>
          <div>
            <dt>{t("contextInsights.cost")}</dt>
            <dd>{formatMoney(request.usage?.costStatus === "unknown" ? undefined : request.usage?.cost?.total)}</dd>
          </div>
          <div><dt>{t("contextInsights.httpStatus")}</dt><dd>{request.providerStatus ?? "—"}</dd></div>
        </dl>
      </section>
      <section className="ci-sec">
        <div className="ci-sec-head">
          <h3>{t("contextInsights.sessionTotals")}</h3>
          <button type="button" className="ci-text-btn" onClick={() => setMoreMetrics((value) => !value)}>
            {t(moreMetrics ? "contextInsights.fewerMetrics" : "contextInsights.moreMetrics")}
          </button>
        </div>
        <div className="ci-kpis">
          <div className="ci-kpi">
            <span>{t("contextInsights.requests")}</span>
            <strong>{count(totals.requestCount)} / {count(snapshot.retention.maxRequests)}</strong>
          </div>
          <div className="ci-kpi"><span>{t("contextInsights.turns")}</span><strong>{count(totals.turnCount)}</strong></div>
          <div className="ci-kpi"><span>{t("contextInsights.cacheRate")}</span><strong>{formatPercent(totals.cacheHitRate)}</strong></div>
          <div className="ci-kpi">
            <span>{t("contextInsights.cost")}</span>
            <strong>{formatMoney(totals.costReports ? totals.cost : undefined)}</strong>
          </div>
        </div>
        {moreMetrics && (
          <dl className="ci-values ci-more-metrics">
            <div><dt>{t("contextInsights.input")}</dt><dd>{hasUsage ? formatTokens(totals.input) : "—"}</dd></div>
            <div><dt>{t("contextInsights.output")}</dt><dd>{hasUsage ? formatTokens(totals.output) : "—"}</dd></div>
            <div><dt>{t("contextInsights.cacheRead")}</dt><dd>{hasCacheRead ? formatTokens(totals.read) : "—"}</dd></div>
            <div><dt>{t("contextInsights.cacheWrite")}</dt><dd>{hasCacheWrite ? formatTokens(totals.write) : "—"}</dd></div>
            <div><dt>{t("contextInsights.reasoning")}</dt><dd>{hasReasoning ? formatTokens(totals.reasoning) : "—"}</dd></div>
            <div><dt>{t("contextInsights.requestDuration")}</dt><dd>{formatDuration(totals.timed ? totals.ms : undefined, t)}</dd></div>
            <div><dt>{t("contextInsights.throughput")}</dt><dd>{totals.throughput === undefined ? "—" : `${formatTokens(totals.throughput)}/s`}</dd></div>
          </dl>
        )}
      </section>
      <details className="ci-notes">
        <summary><IconInfo size={12} />{t("contextInsights.dataNotes")}</summary>
        <ul>
          <li>{t("contextInsights.estimateNote")}</li>
          <li>{t("contextInsights.projectionNote")}</li>
          <li>{t("contextInsights.trendProjection")}</li>
          <li>{t("contextInsights.timingNote")}</li>
          <li>{t("contextInsights.retention", {
            requests: count(snapshot.retention.maxRequests),
            events: count(snapshot.retention.maxEvents),
            droppedRequests: count(snapshot.retention.droppedRequests),
            droppedEvents: count(snapshot.retention.droppedEvents),
          })}</li>
        </ul>
      </details>
    </>
  );
}
