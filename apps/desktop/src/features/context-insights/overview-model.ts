import type {
  ContextInsightsRequest,
  ContextInsightsSnapshot,
  SessionSummary,
  TokenUsageHistoryResult,
} from "@pi-desktop/shared";

export function contextDay(timestamp: number) {
  if (!Number.isFinite(timestamp)) return "";
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Host usage buckets use local calendar days, including DST boundaries. */
export function contextDayRange(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const [year, month, date] = day.split("-").map(Number);
  const start = new Date(year, month - 1, date);
  if (contextDay(start.getTime()) !== day) return null;
  return { startDate: start.getTime(), endDate: new Date(year, month - 1, date + 1).getTime() - 1 };
}

export function recentContextDays(now: number, length: number) {
  const today = new Date(now);
  return Array.from({ length }, (_, index) =>
    contextDay(
      new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - (length - 1 - index),
      ).getTime(),
    ),
  );
}

export function filterOverviewSessions(
  sessions: SessionSummary[],
  options: { query: string; project: string; range: string; day: string; now: number },
  snapshots: ContextInsightsSnapshot[],
) {
  const bySession = new Map(snapshots.map((snapshot) => [snapshot.sessionId, snapshot]));
  return sessions.filter((session) => {
    if (options.project && session.projectPath !== options.project) return false;
    const text =
      `${session.title} ${session.projectName ?? ""} ${session.projectPath ?? ""}`.toLocaleLowerCase();
    if (options.query && !text.includes(options.query.toLocaleLowerCase())) return false;
    if (options.range === "all") return true;
    if (options.range === "day") {
      // updatedAt is the newest activity: it cannot establish or exclude
      // activity on an earlier day in a conversation spanning several days.
      return (
        bySession
          .get(session.id)
          ?.requests.some((request) => contextDay(request.startedAt) === options.day) ?? false
      );
    }
    return (
      new Date(session.updatedAt).getTime() >= options.now - Number(options.range) * 86_400_000
    );
  });
}

export function cacheHitRate(
  totals: Pick<TokenUsageHistoryResult["totals"], "inputTokens" | "cacheReadTokens">,
) {
  const denominator = totals.inputTokens + totals.cacheReadTokens;
  return denominator > 0 ? totals.cacheReadTokens / denominator : undefined;
}

export type OverviewSessionRow = {
  session: SessionSummary;
  latest?: ContextInsightsRequest;
  contextTokens?: number;
  requestCount?: number;
  cost?: number;
};

export type SessionSortKey = "name" | "context" | "requests" | "cost" | "updated";

export function sortSessions<T extends OverviewSessionRow>(
  rows: readonly T[],
  key: SessionSortKey,
  direction: "asc" | "desc",
) {
  const value = (row: T): string | number | undefined => {
    if (key === "name") return row.session.title;
    if (key === "updated") return new Date(row.session.updatedAt).getTime();
    if (key === "context") return row.contextTokens;
    if (key === "requests") return row.requestCount;
    return row.cost;
  };
  return [...rows].sort((a, b) => {
    const left = value(a);
    const right = value(b);
    if (left === undefined || right === undefined) {
      if (left !== right) return left === undefined ? 1 : -1;
      return new Date(b.session.updatedAt).getTime() - new Date(a.session.updatedAt).getTime();
    }
    const compared =
      typeof left === "string" && typeof right === "string"
        ? left.localeCompare(right)
        : Number(left) - Number(right);
    if (compared !== 0) return direction === "asc" ? compared : -compared;
    return new Date(b.session.updatedAt).getTime() - new Date(a.session.updatedAt).getTime();
  });
}

export function chartBucket(range: string): "day" | "week" {
  return range === "all" ? "week" : "day";
}

export type OverviewRange = "7" | "30" | "all";

export type OverviewRangeState = {
  range: OverviewRange | "day";
  day: string;
  previousRange?: OverviewRange;
};

export function enterDay(state: OverviewRangeState, date = ""): OverviewRangeState {
  return {
    ...state,
    range: "day",
    day: date,
    previousRange: state.range === "day" ? (state.previousRange ?? "7") : state.range,
  };
}

export function clearDay(state: OverviewRangeState): OverviewRangeState {
  return { ...state, range: state.previousRange ?? "7", day: "" };
}
