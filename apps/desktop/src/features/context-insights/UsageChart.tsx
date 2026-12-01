import { useTranslation } from "react-i18next";
import type { TokenUsageBucket, TokenUsageHistoryItem } from "@pi-desktop/shared";
import { Button } from "../../components/ui";
import { formatTokens } from "./format";

const DAY = 86_400_000;

function containsDay(item: TokenUsageHistoryItem, bucket: TokenUsageBucket, day: string) {
  const start = item.date.slice(0, 10);
  if (bucket === "day") return start === day;
  if (!day) return false;
  const end = new Date(Date.parse(`${start}T00:00:00Z`) + 7 * DAY).toISOString().slice(0, 10);
  return day >= start && day < end;
}

export function UsageChart({
  items,
  bucket,
  selectedDay,
  onSelectDay,
}: {
  items: TokenUsageHistoryItem[];
  bucket: TokenUsageBucket;
  selectedDay: string;
  onSelectDay: (day: string) => void;
}) {
  const { t } = useTranslation();
  const maxTokens = Math.max(1, ...items.map((item) => item.totalTokens));
  const labelEvery = items.length > 7 ? 5 : 1;
  const title = bucket === "week" ? t("contextInsights.weeklyTokens") : t("contextInsights.dailyUsage");
  const itemLabel = (item: TokenUsageHistoryItem) => t(
    "contextInsights.dailyTokens",
    { date: item.date.slice(0, 10), tokens: formatTokens(item.totalTokens) },
  );
  return (
    <section className="ci-card ci-usage-chart">
      <div className="ci-card-head">
        <h3>{title}</h3>
        <div className="ci-legend">
          <span><i data-series="input" />{t("contextInsights.input")}</span>
          <span><i data-series="cache" />{t("contextInsights.cacheRead")}</span>
          <span><i data-series="output" />{t("contextInsights.output")}</span>
        </div>
      </div>
      <div className="ci-usage-bars">
        {items.map((item) => {
          const day = item.date.slice(0, 10);
          const selected = Boolean(selectedDay && containsDay(item, bucket, selectedDay));
          return (
            <Button
              key={day}
              variant="ghost"
              className="ci-usage-day"
              data-day={day}
              data-selected={selected}
              aria-pressed={selected}
              aria-label={itemLabel(item)}
              title={itemLabel(item)}
              onClick={() => onSelectDay(day)}
            >
              <span
                className="ci-usage-stack"
                style={{ height: `${(100 * item.totalTokens) / maxTokens}%` }}
              >
                <i data-series="input" style={{ flexGrow: item.inputTokens }} />
                <i data-series="cache" style={{ flexGrow: item.cacheReadTokens }} />
                <i data-series="output" style={{ flexGrow: item.outputTokens }} />
              </span>
            </Button>
          );
        })}
      </div>
      <div className="ci-usage-x" aria-hidden="true">
        {items.map((item, index) => (
          <span key={item.date}>
            {index % labelEvery === 0 ? item.date.slice(5) : ""}
          </span>
        ))}
      </div>
    </section>
  );
}
