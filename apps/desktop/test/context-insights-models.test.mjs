import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import i18n from "i18next";
import { catalogs } from "@pi-desktop/i18n";
import { createServer } from "vite";

const server = await createServer({
  root: fileURLToPath(new URL("..", import.meta.url)),
  configFile: false,
  server: { middlewareMode: true, hmr: false, ws: false },
  esbuild: { jsx: "automatic" },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
await i18n.init({
  lng: "en",
  resources: {
    en: { translation: catalogs.en },
    "zh-CN": { translation: catalogs["zh-CN"] },
  },
});
const format = await server.ssrLoadModule("/src/features/context-insights/format.ts");
const panel = await server.ssrLoadModule("/src/features/context-insights/panel-model.ts");
const overview = await server.ssrLoadModule("/src/features/context-insights/overview-model.ts");

test.after(async () => {
  await server.close();
});

const entry = (category, estimatedTokens) => ({
  id: `${category}-${estimatedTokens}`,
  category,
  label: category,
  content: "fixture",
  estimatedTokens,
  originalChars: 7,
  truncated: false,
});

const request = (id, overrides = {}) => ({
  id,
  step: 1,
  turnId: `turn-${id}`,
  startedAt: 1000,
  status: "completed",
  providerId: "fixture",
  modelId: "fixture-model",
  mode: "agent",
  contextWindow: 200,
  estimatedTokens: 350,
  estimateSource: "runtime-usage-anchor",
  contentTruncated: false,
  entries: [],
  ...overrides,
});

const usage = (overrides = {}) => ({
  inputTokens: 70,
  outputTokens: 10,
  cacheReadTokens: 20,
  cacheWriteTokens: 10,
  reasoningTokens: 0,
  totalTokens: 110,
  ...overrides,
});

test("token formatting uses compact K/M values and unknown for invalid input", () => {
  assert.equal(format.formatTokens(undefined), "—");
  assert.equal(format.formatTokens(Number.NaN), "—");
  assert.equal(format.formatTokens(999), "999");
  assert.equal(format.formatTokens(86_400), "86.4K");
  assert.equal(format.formatTokens(200_000), "200K");
  assert.equal(format.formatTokens(1_240_000), "1.24M");
});

test("token deltas preserve sign and use the Unicode minus", () => {
  assert.equal(format.formatTokenDelta(1200), "+1.2K");
  assert.equal(format.formatTokenDelta(-3400), "−3.4K");
  assert.equal(format.formatTokenDelta(0), "0");
});

test("money formatting keeps small costs precise", () => {
  assert.equal(format.formatMoney(undefined), "—");
  assert.equal(format.formatMoney(0.96), "$0.96");
  assert.equal(format.formatMoney(0.0412), "$0.0412");
});

test("duration formatting localizes minutes and carries rounded seconds", () => {
  const en = i18n.getFixedT("en");
  const zhCN = i18n.getFixedT("zh-CN");
  assert.equal(format.formatDuration(undefined, en), "—");
  assert.equal(format.formatDuration(14_200, en), "14.2s");
  assert.equal(format.formatDuration(372_000, en), "6m 12s");
  assert.equal(format.formatDuration(372_000, zhCN), "6 分 12 秒");
  assert.equal(format.formatDuration(59_960, en), "60.0s");
  assert.equal(format.formatDuration(119_960, en), "2m 0s");
  assert.equal(format.formatPercent(undefined), "—");
  assert.equal(format.formatPercent(0.256), "26%");
});

test("occupancy prefers reported prompt usage and labels its source", () => {
  const actual = panel.occupancy(request("actual", { usage: usage() }));
  assert.equal(actual.source, "actual");
  assert.equal(actual.tokens, 100);
  assert.equal(actual.ratio, 0.5);
  const estimated = panel.occupancy(request("estimated"));
  assert.equal(estimated.source, "estimated");
  assert.equal(estimated.tokens, 350);
  assert.equal(
    panel.occupancy(request("no-window", { contextWindow: 0 })).ratio,
    undefined,
  );
});

test("composition rows sort by size, omit zero and compare with the baseline", () => {
  const current = request("current", {
    entries: [entry("system", 100), entry("tools", 50), entry("user", 0)],
  });
  const baseline = request("baseline", {
    entries: [entry("system", 80), entry("tools", 100)],
  });
  const rows = panel.compositionRows(current, baseline);
  assert.deepEqual(rows.map((row) => row.category), ["system", "tools"]);
  assert.deepEqual(rows.map((row) => row.delta), [20, -50]);
  assert.equal(rows[0].share, 2 / 3);
  assert.equal(rows[1].share, 1 / 3);
  assert.equal(rows.reduce((sum, row) => sum + row.share, 0), 1);
  assert.equal(panel.compositionRows(current)[0].delta, undefined);
});

test("trend scaling uses the window, observed maximum or signed magnitude", () => {
  assert.equal(panel.trendScale([50, 100], 200, "total"), 200);
  assert.equal(panel.trendScale([50, 100], undefined, "total"), 100);
  assert.equal(panel.trendScale([50, -120], 200, "delta"), 120);
});

test("request stepping returns only adjacent retained identities", () => {
  const requests = [request("one"), request("two"), request("three")];
  assert.equal(panel.stepRequest(requests, "two", -1), "one");
  assert.equal(panel.stepRequest(requests, "two", 1), "three");
  assert.equal(panel.stepRequest(requests, "one", -1), undefined);
  assert.equal(panel.stepRequest(requests, "three", 1), undefined);
  assert.equal(panel.stepRequest(requests, "missing", 1), undefined);
});

test("request bar state prioritizes preview, then pin, then latest", () => {
  const requests = [
    request("one"),
    request("two"),
    request("compaction", { purpose: "compaction" }),
  ];
  const latest = panel.requestBarState({ requests, pinnedId: null, previewId: null });
  assert.equal(latest.selected.id, "two");
  assert.equal(latest.mode, "latest");
  assert.equal(latest.canPrev, true);
  assert.equal(latest.canNext, true);
  const pinned = panel.requestBarState({ requests, pinnedId: "one", previewId: null });
  assert.equal(pinned.selected.id, "one");
  assert.equal(pinned.mode, "pinned");
  assert.equal(pinned.canPrev, false);
  assert.equal(pinned.canNext, true);
  const preview = panel.requestBarState({ requests, pinnedId: "one", previewId: "compaction" });
  assert.equal(preview.selected.id, "compaction");
  assert.equal(preview.mode, "preview");
  const retired = panel.requestBarState({ requests, pinnedId: "retired", previewId: null });
  assert.equal(retired.selected.id, "two");
  assert.equal(retired.mode, "latest");
});

test("session totals retain all metrics and derive cache hit rate", () => {
  const totals = panel.sessionTotals([
    request("one", { turnId: "turn", durationMs: 2000, usage: usage({ cacheReadTokens: 30 }) }),
    request("two", { turnId: "turn", durationMs: 2000, usage: usage({ cacheReadTokens: 30 }) }),
  ]);
  assert.equal(totals.requestCount, 2);
  assert.equal(totals.turnCount, 1);
  assert.equal(totals.cacheHitRate, 0.3);
  assert.equal(totals.throughput, 5);
  assert.equal(totals.input, 140);
  assert.equal(totals.read, 60);
  assert.equal(panel.sessionTotals([]).cacheHitRate, undefined);
});

test("overview cache hit rate is unknown when its denominator is zero", () => {
  assert.equal(overview.cacheHitRate({ inputTokens: 70, cacheReadTokens: 30 }), 0.3);
  assert.equal(overview.cacheHitRate({ inputTokens: 0, cacheReadTokens: 0 }), undefined);
});

test("session sorting covers every column and direction with missing values last", () => {
  const row = (id, title, updatedAt, values = {}) => ({
    session: { id, title, updatedAt },
    ...values,
  });
  const rows = [
    row("alpha", "Alpha", "2026-11-03T00:00:00Z", {
      contextTokens: 100,
      requestCount: 5,
      cost: 1,
    }),
    row("beta", "Beta", "2026-11-02T00:00:00Z", {
      contextTokens: 200,
      requestCount: 10,
      cost: 2,
    }),
    row("gamma", "Gamma", "2026-11-01T00:00:00Z", {
      contextTokens: 150,
      requestCount: 7,
      cost: 1.5,
    }),
    row("missing", "Delta", "2026-11-04T00:00:00Z"),
  ];
  const ids = (key, direction) =>
    overview.sortSessions(rows, key, direction).map((item) => item.session.id);
  assert.deepEqual(ids("name", "asc"), ["alpha", "beta", "missing", "gamma"]);
  assert.deepEqual(ids("name", "desc"), ["gamma", "missing", "beta", "alpha"]);
  assert.deepEqual(ids("context", "asc"), ["alpha", "gamma", "beta", "missing"]);
  assert.deepEqual(ids("context", "desc"), ["beta", "gamma", "alpha", "missing"]);
  assert.deepEqual(ids("requests", "asc"), ["alpha", "gamma", "beta", "missing"]);
  assert.deepEqual(ids("requests", "desc"), ["beta", "gamma", "alpha", "missing"]);
  assert.deepEqual(ids("cost", "asc"), ["alpha", "gamma", "beta", "missing"]);
  assert.deepEqual(ids("cost", "desc"), ["beta", "gamma", "alpha", "missing"]);
  assert.deepEqual(ids("updated", "asc"), ["gamma", "beta", "alpha", "missing"]);
  assert.deepEqual(ids("updated", "desc"), ["missing", "alpha", "beta", "gamma"]);
});

test("session sorting breaks ties by updated time and keeps zero ahead of missing", () => {
  const row = (id, updatedAt, values = {}) => ({
    session: { id, title: id, updatedAt },
    ...values,
  });
  const tied = [
    row("older", "2026-11-01T00:00:00Z", { contextTokens: 100 }),
    row("newer", "2026-11-02T00:00:00Z", { contextTokens: 100 }),
  ];
  assert.deepEqual(
    overview.sortSessions(tied, "context", "asc").map((item) => item.session.id),
    ["newer", "older"],
  );
  const values = [row("missing", "2026-11-03T00:00:00Z"), row("zero", "2026-11-01T00:00:00Z", { cost: 0 })];
  assert.deepEqual(
    overview.sortSessions(values, "cost", "asc").map((item) => item.session.id),
    ["zero", "missing"],
  );
  assert.deepEqual(
    overview.sortSessions(values, "cost", "desc").map((item) => item.session.id),
    ["zero", "missing"],
  );
});

test("overview chart buckets and day navigation preserve the previous range", () => {
  assert.equal(overview.chartBucket("7"), "day");
  assert.equal(overview.chartBucket("30"), "day");
  assert.equal(overview.chartBucket("all"), "week");
  const initial = { range: "30", day: "" };
  const day = overview.enterDay(initial, "2026-11-28");
  assert.equal(day.range, "day");
  assert.equal(day.day, "2026-11-28");
  assert.equal(day.previousRange, "30");
  const reentered = overview.enterDay(day, "2026-11-27");
  assert.equal(reentered.previousRange, "30");
  assert.equal(overview.clearDay(reentered).range, "30");
  assert.equal(overview.clearDay(reentered).day, "");
  assert.equal(overview.enterDay(initial).day, "");
  assert.equal(overview.clearDay({ range: "day", day: "2026-11-28" }).range, "7");
});
