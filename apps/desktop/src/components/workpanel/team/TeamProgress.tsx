import { useTranslation } from "react-i18next";
import type { TeamSnapshot } from "@pi-desktop/shared";
import {
  TEAM_PROGRESS_LABEL_KEYS,
  TEAM_PROGRESS_SEGMENTS,
  teamProgressCounts,
  type TeamProgressSeg,
} from "../../../lib/team-workbench";
import type { TaskRow } from "../../../lib/team-presentation";

/** §4.3: the segment bar, its legend and the quiet run-limit line. */
export function TeamProgress({ snapshot, rows }: { snapshot: TeamSnapshot; rows: readonly TaskRow[] }) {
  const { t } = useTranslation();
  const counts = teamProgressCounts(rows);
  const limits = snapshot.runLimits;
  const segments = TEAM_PROGRESS_SEGMENTS.filter((segment) => counts[segment] > 0);
  return (
    <div className="team-wb-progress">
      <div className="team-wb-bar" data-testid="team-progress-bar">
        {segments.map((segment) => (
          <i
            key={segment}
            className={`team-wb-segment team-wb-segment-${segment}`}
            data-testid="team-progress-segment"
            data-seg={segment}
            data-count={counts[segment]}
            style={{ flexGrow: counts[segment] }}
          />
        ))}
      </div>
      <div className="team-wb-legend" data-testid="team-progress-legend">
        {segments.map((segment: TeamProgressSeg) => (
          <span key={segment} data-seg={segment}>
            <i className={`team-wb-swatch team-wb-segment-${segment}`} aria-hidden />
            {t(TEAM_PROGRESS_LABEL_KEYS[segment], { count: counts[segment] })}
          </span>
        ))}
      </div>
      {limits ? (
        <div className="team-wb-limit" data-testid="team-run-limit-line">
          {limits.enabled
            ? t("team.runLimitHours", {
                elapsed: (limits.elapsedMs / 3_600_000).toFixed(1),
                soft: limits.softMs / 3_600_000,
                hard: limits.hardMs / 3_600_000,
              })
            : t("team.runLimitDisabled")}
        </div>
      ) : null}
    </div>
  );
}
