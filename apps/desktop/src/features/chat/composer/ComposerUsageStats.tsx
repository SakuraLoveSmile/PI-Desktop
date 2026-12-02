import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { formatCompactTokenCount, type SessionUsageTotals } from "@pi-desktop/shared";
import { calculateCacheRate } from "../../../lib/context-usage";

/** The spoken sentence for the session token total, shared by the strip trigger and its popover row. */
export function sessionTokensAria(t: TFunction, totals: SessionUsageTotals): string {
  const cache = calculateCacheRate(totals.inputTokens, totals.cacheReadTokens);
  return t("chat.usageSessionTokensAria", {
    tokens: formatCompactTokenCount(totals.totalTokens),
    cache: cache === undefined ? t("chat.usageThroughputUnavailable") : `${cache}%`,
  });
}

/**
 * Session-cumulative read-outs inside the usage popover. The figures describe
 * the whole session, while the meter and breakdown above them describe the
 * newest request, so each row carries its own spoken sentence rather than one
 * shared label. Generation speed is not repeated here: it already has a cell in
 * the turn summary.
 */
export function ComposerUsageStats({
  totals,
}: {
  totals: SessionUsageTotals | undefined;
}) {
  const { t } = useTranslation();
  const unavailable = t("chat.usageThroughputUnavailable");
  const cacheHitRate = totals
    ? calculateCacheRate(totals.inputTokens, totals.cacheReadTokens)
    : undefined;
  const unavailableLabel = t("chat.usageSessionStatsUnavailable");

  return (
    <div className="context-inspector-session">
      <span className="context-inspector-label">{t("chat.usageSessionLabel")}</span>
      <div className="context-inspector-session-row" role="group" data-unavailable={!totals}
        aria-label={totals ? sessionTokensAria(t, totals) : unavailableLabel}>
        <span>{t("chat.usageTotalLabel")}</span>
        <b>{totals ? t("chat.usageSessionTokens", { count: formatCompactTokenCount(totals.totalTokens) }) : unavailable}</b>
      </div>
      <div className="context-inspector-session-row" role="group" data-unavailable={!totals}
        aria-label={totals ? t("chat.usageSessionRoundsAria", { rounds: totals.rounds, steps: totals.steps }) : unavailableLabel}>
        <span>{t("chat.usageExecutionHistory")}</span>
        <b>{totals ? `${t("chat.usageSessionRounds", { count: totals.rounds })} · ${t("chat.usageSessionSteps", { count: totals.steps })}` : unavailable}</b>
      </div>
      <div className="context-inspector-session-row" data-unavailable={cacheHitRate === undefined}>
        <span>{t("chat.usageCacheHitLabel")}</span>
        <b title={cacheHitRate === undefined ? t("chat.usageCacheRateUnavailableLabel") : undefined}>
          {cacheHitRate === undefined ? unavailable : `${cacheHitRate}%`}
        </b>
      </div>
    </div>
  );
}
