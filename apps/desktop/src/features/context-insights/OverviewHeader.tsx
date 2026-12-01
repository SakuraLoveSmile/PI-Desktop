import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconCalendar, IconClose } from "../../components/icons";
import { Button, Input, SegmentedControl, Select, TooltipButton } from "../../components/ui";
import type { OverviewRange, OverviewRangeState } from "./overview-model";

const rangeOptions = [
  { value: "7", label: "contextInsights.sevenDays" },
  { value: "30", label: "contextInsights.thirtyDays" },
  { value: "all", label: "contextInsights.allTime" },
] as const;

export function OverviewHeader({
  rangeState,
  projects,
  query,
  project,
  onRange,
  onPickDay,
  onDay,
  onClearDay,
  onQuery,
  onProject,
  onRefresh,
}: {
  rangeState: OverviewRangeState;
  projects: { path: string; name: string }[];
  query: string;
  project: string;
  onRange: (range: OverviewRange) => void;
  onPickDay: () => void;
  onDay: (day: string) => void;
  onClearDay: () => void;
  onQuery: (query: string) => void;
  onProject: (project: string) => void;
  onRefresh: () => void;
}) {
  const { t } = useTranslation();
  const dayInput = useRef<HTMLInputElement>(null);
  const [focusDay, setFocusDay] = useState(false);
  useEffect(() => {
    if (!focusDay || rangeState.range !== "day") return;
    dayInput.current?.focus();
    setFocusDay(false);
  }, [focusDay, rangeState.range]);
  return (
    <header className="ci-overview-head">
      <h1>{t("contextInsights.title")}</h1>
      <SegmentedControl
        className="ci-range-control"
        role="radiogroup"
        label={t("contextInsights.range")}
        value={rangeState.range === "day" ? rangeState.previousRange ?? "7" : rangeState.range}
        onChange={(value) => onRange(value as OverviewRange)}
        options={rangeOptions.map(({ value, label }) => ({ value, label: t(label) }))}
      />
      {rangeState.range === "day" ? (
        <div className="ci-day-chip">
          <Input
            ref={dayInput}
            className="ci-day-input"
            aria-label={t("contextInsights.day")}
            type="date"
            value={rangeState.day}
            onChange={(event) => onDay(event.target.value)}
          />
          <TooltipButton
            type="button"
            className="ci-icon-btn"
            tooltip={t("contextInsights.clearDay")}
            aria-label={t("contextInsights.clearDay")}
            onClick={onClearDay}
          >
            <IconClose size={12} />
          </TooltipButton>
        </div>
      ) : (
        <TooltipButton
          type="button"
          className="ci-icon-btn"
          tooltip={t("contextInsights.pickDay")}
          aria-label={t("contextInsights.pickDay")}
          onClick={() => {
            onPickDay();
            setFocusDay(true);
          }}
        >
          <IconCalendar size={14} />
        </TooltipButton>
      )}
      <Select
        className="ci-project-select"
        aria-label={t("contextInsights.project")}
        value={project}
        onChange={(event) => onProject(event.target.value)}
      >
        <option value="">{t("contextInsights.allProjects")}</option>
        {projects.map((item) => (
          <option key={item.path} value={item.path}>{item.name}</option>
        ))}
      </Select>
      <Input
        className="ci-overview-search"
        aria-label={t("contextInsights.searchSessions")}
        placeholder={t("contextInsights.searchSessions")}
        value={query}
        onChange={(event) => onQuery(event.target.value)}
      />
      <Button onClick={onRefresh}>{t("contextInsights.refresh")}</Button>
    </header>
  );
}
