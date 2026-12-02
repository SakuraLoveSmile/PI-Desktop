import { MAGPIE_EFFORT_LEVELS } from "../../../../electron/shared/magpie-effort-levels";
import { ComposerMenuHeading } from "./ComposerMenuHeading";
import type { TFunction } from "i18next";
import type { ReactNode } from "react";
import {
  IconBot,
  IconChevronDown,
  IconSliders,
  IconChevronRight,
} from "../../../components/icons";
import { AnchoredMenu } from "../../../components/settings/AnchoredMenu";
import { Button, TooltipButton } from "../../../components/ui";
import { ComposerModelList } from "./ComposerModelList";
import type { useComposerModelMenu } from "./hooks/useComposerModelMenu";
import { thinkingLevelLabel } from "./thinking-level-label";
import { ThinkingLevelSlider, effortColor } from "./ThinkingLevelSlider";

type ModelMenuController = ReturnType<typeof useComposerModelMenu>;

export type ComposerModelPickerProps = {
  t: TFunction;
  controller: ModelMenuController;
  modelLabel: string;
  thinkingLabel: string;
  thinkingLevel: string;
  selectedProviderId?: string;
  selectedModelId?: string;
  controlsBlocked: boolean;
  onCloseOtherMenus: () => void;
  rootActions?: ReactNode;
  onOpenModelSettings?: () => void;
};

/** Model/reasoning picker with its keyboard and focus contract intact. */
export function ComposerModelPicker({
  t,
  controller,
  modelLabel,
  thinkingLabel: sessionLabel,
  thinkingLevel,
  selectedProviderId,
  selectedModelId,
  controlsBlocked,
  onCloseOtherMenus,
  rootActions,
  onOpenModelSettings,
}: ComposerModelPickerProps) {
  const {
    open,
    setOpen,
    modelHighlight,
    setModelHighlight,
    modelListRef,
    modelGroups,
    thinkingMenuLevels,
    magpieEffort,
    selectModel,
    commitThinkingLevel,
    onMenuKeyDown,
  } = controller;
  const thinkingLabel = magpieEffort ? thinkingLevelLabel(magpieEffort, t) : sessionLabel;

  const magpieIndex = MAGPIE_EFFORT_LEVELS.findIndex(level => level === magpieEffort);
  const color = effortColor(magpieEffort ? MAGPIE_EFFORT_LEVELS : thinkingMenuLevels, magpieEffort ?? thinkingLevel);

  return (
    <AnchoredMenu
      className="composer-model-thinking"
      open={open}
      onClose={() => setOpen(false)}
      menuClassName="composer-model-menu composer-model-thinking-menu"
      label={`${t("chat.model")} ${t("chat.reasoningLevel")}`}
      role="menu"
      align="end"
      side="top"
      initialFocus="none"
      onMenuKeyDown={onMenuKeyDown}
      trigger={(ref) => (
        <TooltipButton
          ref={ref}
          type="button"
          className={`icon-btn composer-model-thinking-chip ${open ? "active" : ""}`}
          tooltip={`${modelLabel} · ${t("chat.reasoningLevel")}: ${thinkingLabel}`}
          ariaLabel={`${t("chat.model")}: ${modelLabel}. ${t("chat.reasoningLevel")}: ${thinkingLabel}`}
          aria-haspopup="menu"
          aria-expanded={open}
          disabled={controlsBlocked}
          onClick={() => {
            onCloseOtherMenus();
            if (!open) {
              setModelHighlight(-1);
            }
            setOpen((current) => !current);
          }}
        >
          <span className="composer-model-thinking-icon" aria-hidden="true">
            <IconBot size={16} />
          </span>
          <span className="composer-model-thinking-model">{modelLabel}</span>
          <span className="composer-model-thinking-dot" aria-hidden="true">·</span>
          <span className="composer-model-thinking-level" style={{ color }}>{thinkingLabel}</span>
          <IconChevronDown size={12} aria-hidden="true" className="composer-model-thinking-chevron" />
        </TooltipButton>
      )}
    >
      <ComposerMenuHeading icon={<IconBot size={15} aria-hidden />} title={t("chat.modelMenuTitle")} onClose={() => setOpen(false)} />
      {rootActions}
      <ComposerModelList
        t={t} modelListRef={modelListRef}
        modelGroups={modelGroups} modelHighlight={modelHighlight}
        setModelHighlight={setModelHighlight} selectModel={selectModel}
        selectedProviderId={selectedProviderId} selectedModelId={selectedModelId}
      />
      {magpieEffort && (
        <>
          <div className="composer-menu-separator" />
          <div className="composer-effort-meter" role="meter"
            aria-label={t("chat.magpieReasoningReadOnly")}
            aria-valuemin={0} aria-valuemax={MAGPIE_EFFORT_LEVELS.length - 1}
            aria-valuenow={magpieIndex}
            aria-valuetext={thinkingLabel}>
            <div className="composer-model-thinking-title">
              <span>{t("chat.magpieReasoningReadOnly")}</span><b style={{ color }}>{thinkingLabel}</b>
            </div>
            <div className="composer-effort-meter-track" aria-hidden="true">
              {MAGPIE_EFFORT_LEVELS.slice(1).map((level, index) => (
                <span key={level} style={index < magpieIndex
                  ? { backgroundColor: effortColor(MAGPIE_EFFORT_LEVELS, level) } : undefined} />
              ))}
            </div>
          </div>
        </>
      )}
      {!magpieEffort && thinkingMenuLevels.length > 1 ? (
        <>
          <div className="composer-menu-separator" />
          <ThinkingLevelSlider
            key={`${selectedProviderId}:${selectedModelId}:${thinkingMenuLevels.join("|")}`}
            levels={thinkingMenuLevels}
            level={thinkingLevel}
            label={t("chat.reasoningLevel")}
            offLabel={t("chat.thinkingOff")}
            commit={commitThinkingLevel}
          />
        </>
      ) : null}
      {onOpenModelSettings ? (
        <>
          <div className="composer-menu-separator" />
          <Button
            type="button"
            variant="ghost"
            className="composer-model-settings"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onOpenModelSettings();
            }}
          >
            <IconSliders size={15} aria-hidden="true" />
            <span>{t("settings.modelConfigurations")}</span>
            <IconChevronRight className="composer-menu-next" size={14} aria-hidden="true" />
          </Button>
        </>
      ) : null}
    </AnchoredMenu>
  );
}
