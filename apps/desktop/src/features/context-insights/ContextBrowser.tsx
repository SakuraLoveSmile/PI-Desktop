import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ContextInsightsRequest } from "@pi-desktop/shared";
import { IconChevronRight } from "../../components/icons";
import { Input, Select, SegmentedControl } from "../../components/ui";
import { Markdown } from "../../components/Markdown";
import { formatTokenDelta, formatTokens } from "./format";
import { categories, count, searchEntries } from "./model";

function sourceKey(label: string) {
  if (/^(Read|Write|Edit|Glob|Grep|Bash|Task|AskTool|SubmitPlan|ProjectMemory|ProjectHistory|CodeSearch|new_context)$/i.test(label))
    return "contextInsights.sourceBuiltin";
  if (/^mcp[_:.-]/i.test(label)) return "contextInsights.sourceMcp";
  if (/^plugin[_:.-]/i.test(label)) return "contextInsights.sourcePlugin";
  return "contextInsights.sourceUnknown";
}

export function ContextBrowser({
  request,
  baselineRequest,
  loading,
  toolSort,
  onToolSort,
}: {
  request: ContextInsightsRequest | undefined;
  baselineRequest?: ContextInsightsRequest;
  loading: boolean;
  toolSort: "tokens" | "name";
  onToolSort: (sort: "tokens" | "name") => void;
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [assistantFilter, setAssistantFilter] = useState("all");
  const [format, setFormat] = useState<"raw" | "markdown">("raw");
  const entries = searchEntries(request?.entries ?? [], query, assistantFilter);
  return (
    <section className="ci-sec ci-browser">
      <div className="ci-sec-head">
        <h3>{t("contextInsights.contentTitle")}</h3>
        <span>{count(request?.entries.length ?? 0)}</span>
      </div>
      <div className="ci-browser-tools">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={t("contextInsights.searchContext")}
          placeholder={t("contextInsights.searchContext")}
        />
        <SegmentedControl
          className="ci-seg-sm"
          label={t("contextInsights.rendering")}
          value={format}
          onChange={setFormat}
          options={[
            { value: "raw", label: t("contextInsights.raw") },
            { value: "markdown", label: t("contextInsights.markdown") },
          ]}
        />
      </div>
      <SegmentedControl
        className="ci-chips"
        itemClassName="ci-chip"
        label={t("contextInsights.filterAssistant")}
        value={assistantFilter}
        onChange={setAssistantFilter}
        options={["all", "thinking", "calls", "answer"].map((value) => ({
          value,
          label: t(`contextInsights.${value}`),
        }))}
      />
      {loading ? (
        <p role="status">{t("contextInsights.contentLoading")}</p>
      ) : !request ? (
        <p className="ci-muted">{t("contextInsights.contentMissing")}</p>
      ) : (
        <>
          {request.contentTruncated && <p className="ci-notice">{t("contextInsights.truncated")}</p>}
          {!entries.length && <p className="ci-muted">{t("contextInsights.noMatches")}</p>}
          {categories.map((category) => {
            const rows = entries.filter((entry) => entry.category === category);
            if (
              !rows.length &&
              (query.trim() ||
                !baselineRequest?.entries.some((entry) => entry.category === category))
            )
              return null;
            if (category === "tools")
              rows.sort((a, b) =>
                toolSort === "name"
                  ? a.label.localeCompare(b.label)
                  : b.estimatedTokens - a.estimatedTokens,
              );
            const categoryRows = request.entries.filter((entry) => entry.category === category);
            const before = baselineRequest?.entries.filter((entry) => entry.category === category) ?? [];
            const tokenDelta =
              categoryRows.reduce((sum, row) => sum + row.estimatedTokens, 0) -
              before.reduce((sum, row) => sum + row.estimatedTokens, 0);
            return (
              <details key={category} className="ci-category" open={query.trim() ? true : undefined}>
                <summary>
                  <IconChevronRight className="ci-disclosure-icon" size={13} />
                  <i data-category={category} />
                  <strong>{t(`contextInsights.${category}`)}</strong>
                  <span className="ci-category-tokens">
                    ≈{formatTokens(rows.reduce((sum, row) => sum + row.estimatedTokens, 0))}
                  </span>
                  {baselineRequest && <span className="ci-category-change">{formatTokenDelta(tokenDelta)}</span>}
                </summary>
                {category === "tools" && (
                  <Select
                    value={toolSort}
                    onChange={(event) => onToolSort(event.target.value === "name" ? "name" : "tokens")}
                    aria-label={t("contextInsights.toolSort")}
                  >
                    <option value="tokens">{t("contextInsights.tokens")}</option>
                    <option value="name">{t("contextInsights.name")}</option>
                  </Select>
                )}
                {rows.map((entry) => (
                  <details key={entry.id} className="ci-entry" open={query.trim() ? true : undefined}>
                    <summary>
                      <span className="ci-entry-label">{entry.label}</span>
                      {category === "tools" && (
                        <span className="ci-src">{t(sourceKey(entry.label))}</span>
                      )}
                      <span className="ci-entry-tokens">≈{formatTokens(entry.estimatedTokens)}</span>
                    </summary>
                    {entry.truncated && <p className="ci-muted">{t("contextInsights.truncated")}</p>}
                    {entry.contentOmitted ? (
                      <p className="ci-muted">{t("contextInsights.omitted")}</p>
                    ) : format === "markdown" ? (
                      <div className="prose-chat ci-content">
                        <Markdown source={entry.content} renderDiagrams={false} />
                      </div>
                    ) : (
                      <pre className="ci-content">{entry.content}</pre>
                    )}
                    {entry.images?.length ? (
                      <p className="ci-muted">
                        {t("contextInsights.imageMetadata", { count: entry.images.length })} ·{" "}
                        {entry.images
                          .map((image) => `${image.mimeType} ${formatTokens(image.encodedBytes)} B`)
                          .join(", ")}
                      </p>
                    ) : null}
                  </details>
                ))}
              </details>
            );
          })}
          {request.providerPayload ? (
            <details className="ci-category ci-payload">
              <summary>
                <IconChevronRight className="ci-disclosure-icon" size={13} />
                <strong>{t("contextInsights.providerPayload")}</strong>
              </summary>
              <p className="ci-muted">{t("contextInsights.payloadNote")}</p>
              {request.providerPayload.truncated && (
                <p className="ci-muted">{t("contextInsights.truncated")}</p>
              )}
              {format === "markdown" ? (
                <div className="prose-chat ci-content">
                  <Markdown source={request.providerPayload.content} renderDiagrams={false} />
                </div>
              ) : (
                <pre className="ci-content">{request.providerPayload.content}</pre>
              )}
            </details>
          ) : (
            <p className="ci-muted">{t("contextInsights.noProviderPayload")}</p>
          )}
        </>
      )}
    </section>
  );
}
