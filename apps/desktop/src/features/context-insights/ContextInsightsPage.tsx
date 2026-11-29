import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  ContextInsightsSnapshot,
  SessionSummary,
  TokenUsageHistoryResult,
} from "@pi-desktop/shared";
import { Button } from "../../components/ui";
import { api } from "../../lib/api";
import { useAppStore } from "../../stores/app-store";
import { toolWorkPanelTab } from "../../lib/work-panel-tabs";
import { usageTotals } from "./model";
import {
  chartBucket,
  clearDay,
  contextDay as isoDay,
  contextDayRange,
  enterDay,
  filterOverviewSessions,
  recentContextDays,
  sortSessions,
  type OverviewRange,
  type OverviewRangeState,
  type SessionSortKey,
} from "./overview-model";
import { OverviewHeader } from "./OverviewHeader";
import { OverviewKpis } from "./OverviewKpis";
import { readOverviewSnapshots } from "./service";
import { SessionTable, type SessionSort } from "./SessionTable";
import { UsageChart } from "./UsageChart";
import { UsageHeatmap } from "./UsageHeatmap";

const PAGE_SIZE = 40;
const DAY = 86_400_000;

export function ContextInsightsPage() {
  const { t } = useTranslation();
  const selectSession = useAppStore((state) => state.selectSession);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [snapshots, setSnapshots] = useState<ContextInsightsSnapshot[]>([]);
  const [daySnapshots, setDaySnapshots] = useState<ContextInsightsSnapshot[]>([]);
  const [dayScanning, setDayScanning] = useState(false);
  const [history, setHistory] = useState<TokenUsageHistoryResult | null>(null);
  const [rangeHistory, setRangeHistory] = useState<TokenUsageHistoryResult | null>(null);
  const [allHistory, setAllHistory] = useState<TokenUsageHistoryResult | null>(null);
  const [rangeState, setRangeState] = useState<OverviewRangeState>({ range: "7", day: "" });
  const [query, setQuery] = useState("");
  const [project, setProject] = useState("");
  const [sort, setSort] = useState<SessionSort>({ key: "updated", direction: "desc" });
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState(false);
  const [metadataError, setMetadataError] = useState(false);
  const [loading, setLoading] = useState(true);
  const { range, day } = rangeState;
  const chartRange = range === "day" ? rangeState.previousRange ?? "7" : range;

  useEffect(() => {
    let disposed = false;
    setLoading(true);
    setError(false);
    void Promise.all([
      api.listSessions(),
      api.getTokenUsageHistory({
        startDate: Date.now() - 84 * DAY,
        endDate: Date.now(),
        bucket: "day",
      }),
    ])
      .then(([catalog, usage]) => {
        if (disposed) return;
        setSessions(catalog.sessions);
        setHistory(usage);
      })
      .catch(() => {
        if (!disposed) setError(true);
      })
      .finally(() => {
        if (!disposed) setLoading(false);
      });
    return () => {
      disposed = true;
    };
  }, [refresh]);

  useEffect(() => {
    let disposed = false;
    setRangeHistory(null);
    const selectedDay = contextDayRange(day);
    const startDate = range === "all"
      ? 0
      : range === "day"
        ? (selectedDay?.startDate ?? Number.NaN)
        : Date.now() - Number(range) * DAY;
    if (!Number.isFinite(startDate)) return;
    const endDate = range === "day" ? selectedDay?.endDate : Date.now();
    void api
      .getTokenUsageHistory({ startDate, endDate, bucket: "day" })
      .then((data) => {
        if (!disposed) setRangeHistory(data);
      })
      .catch(() => {
        if (!disposed) setError(true);
      });
    return () => {
      disposed = true;
    };
  }, [day, range, refresh]);

  useEffect(() => {
    if (chartRange !== "all") return;
    let disposed = false;
    setAllHistory(null);
    void api
      .getTokenUsageHistory({ startDate: 0, endDate: Date.now(), bucket: "week" })
      .then((data) => {
        if (!disposed) setAllHistory(data);
      })
      .catch(() => {
        if (!disposed) setError(true);
      });
    return () => {
      disposed = true;
    };
  }, [chartRange, refresh]);

  const filtered = useMemo(
    () => filterOverviewSessions(
      sessions,
      { project, query, range, day, now: Date.now() },
      daySnapshots,
    ),
    [day, daySnapshots, project, query, range, sessions],
  );
  useEffect(() => {
    if (range !== "day") return;
    const controller = new AbortController();
    setDayScanning(true);
    setDaySnapshots([]);
    void readOverviewSnapshots(sessions, controller.signal, setDaySnapshots)
      .catch(() => {
        if (!controller.signal.aborted) setMetadataError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setDayScanning(false);
      });
    return () => controller.abort();
  }, [sessions, range, refresh]);

  const orderedSessions = useMemo(() => {
    const globalSort = sort.key === "name" || sort.key === "updated";
    return sortSessions(
      filtered.map((session) => ({ session })),
      globalSort ? sort.key : "updated",
      globalSort ? sort.direction : "desc",
    ).map((row) => row.session);
  }, [filtered, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const pageSessions = useMemo(
    () => orderedSessions.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [orderedSessions, safePage],
  );
  useEffect(() => {
    if (range === "day") {
      setSnapshots(daySnapshots.filter((snapshot) =>
        pageSessions.some((session) => session.id === snapshot.sessionId),
      ));
      return;
    }
    const controller = new AbortController();
    setSnapshots([]);
    setMetadataError(false);
    void readOverviewSnapshots(pageSessions, controller.signal, setSnapshots).catch(() => {
      if (!controller.signal.aborted) setMetadataError(true);
    });
    return () => controller.abort();
  }, [daySnapshots, pageSessions, range, refresh]);

  const projects = useMemo(() => [...new Set(
    sessions.map((session) => session.projectPath).filter((path): path is string => Boolean(path)),
  )].sort().map((path) => ({
    path,
    name: sessions.find((session) => session.projectPath === path)?.projectName || path,
  })), [sessions]);
  const days = recentContextDays(Date.now(), 84);
  const chartItems = useMemo(() => {
    if (chartRange === "all") return allHistory?.items ?? [];
    return history?.items.slice(-Number(chartRange)) ?? [];
  }, [allHistory, chartRange, history]);
  const captures = new Map(snapshots.map((snapshot) => [snapshot.sessionId, snapshot]));
  const rows = sortSessions(
    pageSessions
      .filter((session) => {
        const captured = captures.get(session.id)?.requests;
        if (!captured?.length || range === "all") return true;
        return captured.some((request) =>
          range === "day"
            ? isoDay(request.startedAt) === day
            : request.startedAt >= Date.now() - Number(range) * DAY,
        );
      })
      .map((session) => {
        const snapshot = captures.get(session.id);
        const latest = snapshot?.requests.at(-1);
        const totals = usageTotals(snapshot?.requests ?? []);
        return {
          session,
          latest,
          contextTokens: latest?.estimatedTokens,
          requestCount: snapshot?.requests.length,
          cost: totals.costReports ? totals.cost : undefined,
        };
      }),
    sort.key,
    sort.direction,
  );
  const rangeLabel = range === "day"
    ? t("contextInsights.day")
    : range === "all"
      ? t("contextInsights.allTime")
      : t(range === "7" ? "contextInsights.sevenDays" : "contextInsights.thirtyDays");
  const changeSort = (key: SessionSortKey) => {
    setSort((previous) => previous.key === key
      ? { key, direction: previous.direction === "asc" ? "desc" : "asc" }
      : { key, direction: key === "name" ? "asc" : "desc" });
    setPage(0);
  };
  const selectDay = (date: string) => {
    setRangeState((previous) => enterDay(previous, date));
    setPage(0);
  };
  const open = (session: SessionSummary) => {
    void selectSession(session.id).then(() => {
      if (useAppStore.getState().activeSessionId === session.id)
        useAppStore.getState().openWorkPanelTabForSession(session.id, toolWorkPanelTab("context"));
    });
  };
  return (
    <div className="route-scroll">
      <main className="page-frame context-insights ci-overview" aria-label={t("contextInsights.title")}>
        <OverviewHeader
          rangeState={rangeState}
          projects={projects}
          query={query}
          project={project}
          onRange={(value: OverviewRange) => {
            setRangeState({ range: value, day: "" });
            setPage(0);
          }}
          onPickDay={() => selectDay("")}
          onDay={(value) => {
            setRangeState((previous) => ({ ...previous, day: value }));
            setPage(0);
          }}
          onClearDay={() => {
            setRangeState(clearDay);
            setPage(0);
          }}
          onQuery={(value) => {
            setQuery(value);
            setPage(0);
          }}
          onProject={(value) => {
            setProject(value);
            setPage(0);
          }}
          onRefresh={() => setRefresh((value) => value + 1)}
        />
        {error && <p role="alert" className="ci-note">{t("contextInsights.error")}</p>}
        {loading ? (
          <p role="status">{t("contextInsights.loading")}</p>
        ) : (
          <>
            <OverviewKpis totals={rangeHistory?.totals} rangeLabel={rangeLabel} />
            <div className="ci-chart-row">
              <UsageChart
                items={chartItems}
                bucket={chartBucket(chartRange)}
                selectedDay={range === "day" ? day : ""}
                onSelectDay={selectDay}
              />
              <UsageHeatmap
                days={days}
                items={history?.items ?? []}
                selectedDay={range === "day" ? day : ""}
                onSelectDay={selectDay}
              />
            </div>
            {metadataError && <p className="ci-note" role="alert">{t("contextInsights.metadataError")}</p>}
            {dayScanning && range === "day" ? (
              <p role="status">{t("contextInsights.loading")}</p>
            ) : !filtered.length ? (
              <p>{t("contextInsights.noSessions")}</p>
            ) : null}
            <SessionTable rows={rows} sort={sort} onSort={changeSort} onOpen={(row) => open(row.session)} />
            <div className="ci-pagination">
              <Button disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>
                {t("contextInsights.previous")}
              </Button>
              <span>{t("contextInsights.page", { page: safePage + 1, pages })}</span>
              <Button disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)}>
                {t("contextInsights.next")}
              </Button>
            </div>
            <details className="ci-notes">
              <summary>{t("contextInsights.dataNotes")}</summary>
              <ul>
                <li>{t("contextInsights.overviewDataNote")}</li>
                {range === "day" && <li>{t("contextInsights.daySampleNote")}</li>}
              </ul>
            </details>
          </>
        )}
      </main>
    </div>
  );
}
