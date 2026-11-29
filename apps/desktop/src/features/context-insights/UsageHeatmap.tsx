import { useTranslation } from "react-i18next";
import type { TokenUsageHistoryItem } from "@pi-desktop/shared";
import { Button } from "../../components/ui";
import { formatTokens } from "./format";

export function UsageHeatmap({
  days,
  items,
  selectedDay,
  onSelectDay,
}: {
  days: string[];
  items: TokenUsageHistoryItem[];
  selectedDay: string;
  onSelectDay: (day: string) => void;
}) {
  const { t } = useTranslation();
  const usage = new Map(items.map((item) => [item.date.slice(0, 10), item.totalTokens]));
  const maxTokens = Math.max(1, ...usage.values());
  return (
    <section className="ci-card ci-usage-heatmap">
      <h3>{t("contextInsights.last12Weeks")}</h3>
      <div className="ci-heatmap">
        <div className="ci-heatmap-grid">
          {days.map((day) => {
            const tokens = usage.get(day) ?? 0;
            const level = tokens === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((4 * tokens) / maxTokens)));
            const label = t("contextInsights.dailyTokens", { date: day, tokens: formatTokens(tokens) });
            return (
              <Button
                key={day}
                variant="ghost"
                className="ci-heatmap-cell"
                data-day={day}
                data-level={level}
                data-selected={day === selectedDay}
                aria-pressed={day === selectedDay}
                aria-label={label}
                title={label}
                onClick={() => onSelectDay(day)}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
