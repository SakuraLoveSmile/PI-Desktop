import type { ContextInsightsCategory, ContextInsightsRequest } from "@pi-desktop/shared";
import { categories, requestActual, usageTotals } from "./model";
import type { ContextInsightsPreferences } from "./preferences";

export function occupancy(request: ContextInsightsRequest) {
  const window = request.contextWindow > 0 ? request.contextWindow : undefined;
  const tokens = request.usage
    ? (requestActual(request.usage) ?? request.estimatedTokens)
    : request.estimatedTokens;
  return {
    tokens,
    source: request.usage ? ("actual" as const) : ("estimated" as const),
    ratio: window === undefined ? undefined : tokens / window,
  };
}

export function compositionRows(
  request: ContextInsightsRequest,
  baseline?: ContextInsightsRequest,
) {
  const tokensByCategory = new Map<ContextInsightsCategory, number>();
  for (const entry of request.entries)
    tokensByCategory.set(
      entry.category,
      (tokensByCategory.get(entry.category) ?? 0) + entry.estimatedTokens,
    );
  const baselineTokens = new Map<ContextInsightsCategory, number>();
  for (const entry of baseline?.entries ?? [])
    baselineTokens.set(
      entry.category,
      (baselineTokens.get(entry.category) ?? 0) + entry.estimatedTokens,
    );
  const total = [...tokensByCategory.values()].reduce((sum, tokens) => sum + tokens, 0);
  return categories
    .map((category) => {
      const tokens = tokensByCategory.get(category) ?? 0;
      const previous = baselineTokens.get(category);
      return {
        category,
        tokens,
        share: tokens / total,
        ...(previous === undefined ? {} : { delta: tokens - previous }),
      };
    })
    .filter((row) => row.tokens > 0)
    .sort((a, b) => b.tokens - a.tokens);
}

export function trendScale(
  values: readonly number[],
  window: number | undefined,
  measure: ContextInsightsPreferences["measure"],
) {
  if (measure === "delta") return Math.max(0, ...values.map((value) => Math.abs(value)));
  return window !== undefined && window > 0 ? window : Math.max(0, ...values);
}

export function stepRequest(
  requests: readonly ContextInsightsRequest[],
  currentId: string | undefined,
  step: -1 | 1,
) {
  const index = requests.findIndex((request) => request.id === currentId);
  return index < 0 ? undefined : requests[index + step]?.id;
}

export function requestBarState({
  requests,
  pinnedId,
  previewId,
}: {
  requests: readonly ContextInsightsRequest[];
  pinnedId: string | null;
  previewId: string | null;
}) {
  const latest =
    requests.findLast(
      (request) => request.purpose !== "subagent" && request.purpose !== "compaction",
    ) ?? requests.at(-1);
  const preview = requests.find((request) => request.id === previewId);
  const pinned = requests.find((request) => request.id === pinnedId);
  const selected = preview ?? pinned ?? latest;
  const selectedIndex = requests.findIndex((request) => request.id === selected?.id);
  return {
    selected,
    mode: preview ? ("preview" as const) : pinned ? ("pinned" as const) : ("latest" as const),
    canPrev: selectedIndex > 0,
    canNext: selectedIndex >= 0 && selectedIndex < requests.length - 1,
  };
}

export function sessionTotals(requests: ContextInsightsRequest[]) {
  const totals = usageTotals(requests);
  const cacheTokens = totals.input + totals.read;
  return {
    ...totals,
    requestCount: requests.length,
    turnCount: new Set(requests.flatMap((request) => (request.turnId ? [request.turnId] : []))).size,
    cacheHitRate: cacheTokens > 0 ? totals.read / cacheTokens : undefined,
    throughput: totals.ms > 0 && totals.reports ? totals.output / (totals.ms / 1000) : undefined,
  };
}
