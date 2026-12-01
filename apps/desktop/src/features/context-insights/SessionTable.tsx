import { useTranslation } from "react-i18next";
import { IconArrowDown, IconArrowUp } from "../../components/icons";
import { Button } from "../../components/ui";
import { formatMoney, formatTokens } from "./format";
import { count } from "./model";
import type { OverviewSessionRow, SessionSortKey } from "./overview-model";

export type SessionSort = {
  key: SessionSortKey;
  direction: "asc" | "desc";
};

type SessionColumn =
  | { key: SessionSortKey; label: string; sample?: boolean; sortable?: true }
  | { key: "composition"; label: string; sortable: false };

export function SessionTable({
  rows,
  sort,
  onSort,
  onOpen,
}: {
  rows: OverviewSessionRow[];
  sort: SessionSort;
  onSort: (key: SessionSortKey) => void;
  onOpen: (row: OverviewSessionRow) => void;
}) {
  const { t } = useTranslation();
  const columns: SessionColumn[] = [
    { key: "name", label: t("contextInsights.name") },
    { key: "context", label: t("contextInsights.colContext"), sample: true },
    { key: "composition", label: t("contextInsights.colComposition"), sortable: false },
    { key: "requests", label: t("contextInsights.requests"), sample: true },
    { key: "cost", label: t("contextInsights.cost"), sample: true },
    { key: "updated", label: t("contextInsights.updated") },
  ];
  return (
    <section className="ci-session-table" role="table" aria-label={t("contextInsights.sessionsTable")}>
      <div className="ci-session-header" role="row">
        {columns.map((column) => {
          const active = sort.key === column.key;
          return (
            <div
              key={column.key}
              role="columnheader"
              data-col={column.key}
              aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
            >
              {column.sortable === false ? column.label : (
                <button type="button" onClick={() => onSort(column.key)}>
                  {column.label}{column.sample ? " *" : ""}
                  {active && (sort.direction === "asc" ? <IconArrowUp size={12} /> : <IconArrowDown size={12} />)}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {rows.map((row) => {
        const latest = row.latest;
        const window = latest && latest.contextWindow > 0 ? latest.contextWindow : undefined;
        const ratio = window && row.contextTokens !== undefined ? row.contextTokens / window : undefined;
        const remaining = ratio === undefined ? undefined : 1 - ratio;
        const warning = remaining !== undefined && remaining <= 0.1
          ? "error"
          : remaining !== undefined && remaining <= 0.25
            ? "warning"
            : undefined;
        return (
          <div className="ci-session-row" role="row" key={row.session.id}>
            <div role="cell" data-col="name">
              <Button
                variant="ghost"
                className="ci-session-title"
                aria-label={t("contextInsights.openSession", { title: row.session.title })}
                onClick={() => onOpen(row)}
              >
                {row.session.title}
              </Button>
            </div>
            <div role="cell" data-col="context">
              {latest ? (
                <div className="ci-context-value">
                  <span
                    className="ci-mini-meter"
                    role="img"
                    aria-label={t("contextInsights.colContext")}
                    data-warning={warning}
                  >
                    <i style={{ width: `${Math.min(100, Math.max(0, (ratio ?? 0) * 100))}%` }} />
                  </span>
                  <span>{formatTokens(row.contextTokens)} / {formatTokens(window)}</span>
                </div>
              ) : (
                <span className="ci-muted">{t("contextInsights.notCaptured")}</span>
              )}
            </div>
            <div role="cell" data-col="composition">
              {latest ? (
                <span className="ci-mini-stack" role="img" aria-label={t("contextInsights.composition")}>
                  {latest.entries.filter((entry) => entry.estimatedTokens > 0).map((entry) => (
                    <i
                      key={entry.id}
                      data-category={entry.category}
                      style={{ flexGrow: entry.estimatedTokens }}
                      title={`${entry.label}: ≈${formatTokens(entry.estimatedTokens)}`}
                    />
                  ))}
                </span>
              ) : "—"}
            </div>
            <div
              role="cell"
              data-col="requests"
              title={row.requestCount === undefined ? undefined : t("contextInsights.recordedRequests", { count: row.requestCount })}
            >
              {row.requestCount === undefined ? "—" : count(row.requestCount)}
            </div>
            <div role="cell" data-col="cost">{formatMoney(row.cost)}</div>
            <div role="cell" data-col="updated">
              <time className="ci-muted">{new Date(row.session.updatedAt).toLocaleString()}</time>
            </div>
          </div>
        );
      })}
      <p className="ci-muted ci-sample-sort-note">{t("contextInsights.sampleSortNote")}</p>
    </section>
  );
}
