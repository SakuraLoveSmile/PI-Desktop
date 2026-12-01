import { useTranslation } from "react-i18next";
import type { TokenUsageHistoryResult } from "@pi-desktop/shared";
import { count } from "./model";
import { formatPercent, formatTokens } from "./format";
import { cacheHitRate } from "./overview-model";

export function OverviewKpis({
  totals,
  rangeLabel,
}: {
  totals?: TokenUsageHistoryResult["totals"];
  rangeLabel: string;
}) {
  const { t } = useTranslation();
  const items = [
    { label: t("contextInsights.kpiTotal"), value: formatTokens(totals?.totalTokens) },
    { label: t("contextInsights.input"), value: formatTokens(totals?.inputTokens) },
    { label: t("contextInsights.output"), value: formatTokens(totals?.outputTokens) },
    { label: t("contextInsights.cacheRate"), value: formatPercent(totals ? cacheHitRate(totals) : undefined) },
    { label: t("contextInsights.turns"), value: totals ? count(totals.turnCount) : "—" },
  ];
  return (
    <section className="ci-kpi-grid" aria-label={t("contextInsights.globalUsage")}>
      {items.map((item) => (
        <div className="ci-kpi-tile" key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          <small>{rangeLabel} · {t("contextInsights.fromUsageHistory")}</small>
        </div>
      ))}
    </section>
  );
}
