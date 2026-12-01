import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AnchoredMenu } from "../../settings/AnchoredMenu";
import { IconMore, IconRefresh, IconUsers, IconWorkflow } from "../../icons";
import { TooltipButton } from "../../ui";
import type { TeamStatusLine } from "../../../lib/team-workbench";

/** §4.1: icon, title, one status line, the panorama entry and the overflow menu. */
export function TeamWorkbenchHeader({ status, onOpenPanorama, onRefresh }: {
  status: TeamStatusLine;
  onOpenPanorama: () => void;
  onRefresh: () => void;
}) {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="team-wb-header" data-testid="team-workbench-header">
      <IconUsers size={16} aria-hidden />
      <span className="team-wb-title">{t("team.title")}</span>
      <span className="team-wb-status" data-testid="team-status-line" data-state={status.state} data-tone={status.tone}>
        <i className="team-wb-dot" aria-hidden />
        <span className="team-wb-status-text" title={t(status.labelKey, { count: status.count })}>
          {t(status.labelKey, { count: status.count })}
        </span>
      </span>
      <button type="button" className="team-wb-panorama" data-testid="team-open-panorama" onClick={onOpenPanorama}>
        <IconWorkflow size={14} aria-hidden />
        <span>{t("team.workbench.panorama")}</span>
      </button>
      <AnchoredMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        align="end"
        role="menu"
        menuClassName="context-menu"
        label={t("team.workbench.moreActions")}
        trigger={(ref) => (
          <TooltipButton
            ref={ref}
            type="button"
            className="team-wb-more"
            tooltip={t("team.workbench.moreActions")}
            ariaLabel={t("team.workbench.moreActions")}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            data-testid="team-more-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <IconMore size={16} />
          </TooltipButton>
        )}
      >
        <TeamMoreMenuItems onRefresh={() => { setMenuOpen(false); onRefresh(); }} />
      </AnchoredMenu>
    </header>
  );
}

/** §4.1 and FD15: the one item the overflow menu holds. */
export function TeamMoreMenuItems({ onRefresh }: { onRefresh: () => void }) {
  const { t } = useTranslation();
  return (
    <button type="button" role="menuitem" className="context-menu-item" data-testid="team-refresh" onClick={onRefresh}>
      <IconRefresh size={14} aria-hidden />
      <span>{t("team.refresh")}</span>
    </button>
  );
}
