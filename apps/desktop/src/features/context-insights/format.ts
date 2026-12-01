import { formatCompactTokenCount } from "@pi-desktop/shared";

type DurationTranslator = (
  key: "contextInsights.durationMinutes",
  options: { minutes: number; seconds: number },
) => string;

export function formatTokens(value?: number) {
  return value === undefined || !Number.isFinite(value)
    ? "—"
    : formatCompactTokenCount(Math.round(value));
}

export function formatTokenDelta(value: number) {
  if (value > 0) return `+${formatTokens(value)}`;
  if (value < 0) return `−${formatTokens(-value)}`;
  return "0";
}

export function formatMoney(value?: number) {
  if (value === undefined) return "—";
  return `$${value.toFixed(value >= 0.1 ? 2 : 4)}`;
}

export function formatDuration(ms: number | undefined, t: DurationTranslator) {
  if (ms === undefined) return "—";
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const seconds = Math.round(ms / 1000);
  return t("contextInsights.durationMinutes", {
    minutes: Math.floor(seconds / 60),
    seconds: seconds % 60,
  });
}

export function formatPercent(ratio?: number) {
  return ratio === undefined ? "—" : `${Math.round(ratio * 100)}%`;
}
