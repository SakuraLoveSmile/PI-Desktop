import { useTranslation } from "react-i18next";
import type { ContextInsightsRequest } from "@pi-desktop/shared";
import { IconChevronLeft, IconChevronRight } from "../../components/icons";
import { TooltipButton } from "../../components/ui";
import { requestBarState, stepRequest } from "./panel-model";

export function RequestBar({
  requests,
  pinnedId,
  previewId,
  onPin,
  onPreview,
}: {
  requests: ContextInsightsRequest[];
  pinnedId: string | null;
  previewId: string | null;
  onPin: (id: string | null) => void;
  onPreview: (id: string | null) => void;
}) {
  const { t } = useTranslation();
  const state = requestBarState({ requests, pinnedId, previewId });
  const step = (direction: -1 | 1) => {
    const id = stepRequest(requests, state.selected?.id, direction);
    if (!id) return;
    onPin(id);
    onPreview(null);
  };
  const modeKey = {
    latest: "contextInsights.requestLatest",
    pinned: "contextInsights.requestPinned",
    preview: "contextInsights.requestPreview",
  }[state.mode];
  return (
    <div className="ci-request-bar" data-pinned={state.mode === "pinned"}>
      <TooltipButton
        type="button"
        className="ci-icon-btn"
        tooltip={t("contextInsights.previousRequest")}
        disabled={!state.canPrev}
        onClick={() => step(-1)}
      >
        <IconChevronLeft size={14} />
      </TooltipButton>
      <div className="ci-request-meta">
        {t(modeKey)} · {t("contextInsights.requestStep", { step: state.selected?.step ?? 0 })} ·{" "}
        {state.selected?.modelId}
      </div>
      {state.mode === "pinned" && (
        <button type="button" className="ci-text-btn" onClick={() => onPin(null)}>
          {t("contextInsights.backToLatest")}
        </button>
      )}
      <TooltipButton
        type="button"
        className="ci-icon-btn"
        tooltip={t("contextInsights.nextRequest")}
        disabled={!state.canNext}
        onClick={() => step(1)}
      >
        <IconChevronRight size={14} />
      </TooltipButton>
    </div>
  );
}
