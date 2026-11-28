import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ContextInsightsEvent, ContextInsightsRequest } from "@pi-desktop/shared";
import { SegmentedControl } from "../../components/ui";
import { ContextEventIcon } from "./ContextTrend";
import { formatTokens } from "./format";

export function ContextEvents({
  requests,
  events,
}: {
  requests: ContextInsightsRequest[];
  events: ContextInsightsEvent[];
}) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState("all");
  const visible = events.filter((event) => filter === "all" || event.type === filter);
  return (
    <section className="ci-sec ci-events">
      <div className="ci-sec-head"><h3>{t("contextInsights.events")}</h3></div>
      <SegmentedControl
        className="ci-chips"
        itemClassName="ci-chip"
        label={t("contextInsights.eventFilter")}
        value={filter}
        onChange={setFilter}
        options={["all", "compaction", "prune", "model", "mode", "injection"].map((value) => ({
          value,
          label: t(`contextInsights.${value}`),
        }))}
      />
      {visible.length ? (
        <div className="ci-event-list">
          {visible.map((event) => {
            const step = requests.find((request) => request.id === event.requestId)?.step;
            return (
              <div key={event.id} className="ci-event-row">
                <span>{step ?? "—"}</span>
                <span className="ci-event-icon"><ContextEventIcon type={event.type} /></span>
                <span className="ci-event-label" title={event.label}>
                  {t(`contextInsights.${event.type}`)} · {event.label}
                </span>
                <span>
                  {event.tokensBefore === undefined
                    ? "—"
                    : `${formatTokens(event.tokensBefore)} → ${formatTokens(event.tokensAfter)}`}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="ci-muted">{t("contextInsights.noEvents")}</p>
      )}
    </section>
  );
}
