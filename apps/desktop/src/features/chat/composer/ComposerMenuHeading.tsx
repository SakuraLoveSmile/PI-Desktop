import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { IconX } from "../../../components/icons";
import { TooltipButton } from "../../../components/ui";

export function ComposerMenuHeading({ icon, title, onClose }: {
  icon: ReactNode;
  title: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return <div className="composer-menu-heading">
    {icon}<span className="composer-menu-title">{title}</span>
    <TooltipButton type="button" className="icon-btn composer-menu-dismiss"
      ariaLabel={t("common.close")} tooltip={t("common.close")} onClick={onClose}>
      <IconX size={13} aria-hidden />
    </TooltipButton>
  </div>;
}
