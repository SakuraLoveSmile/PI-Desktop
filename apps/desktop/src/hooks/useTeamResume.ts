import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../lib/api";
import { useAppStore } from "../stores/app-store";
import { useTeamSnapshot } from "./useTeamSnapshot";

/**
 * The one resume action (OD8, B-02). The panel strip and the chat attention card
 * call this hook, so both surfaces send the same IPC call, show 正在保存… from the
 * same `resuming` flag, and report a run-limit refusal the same way.
 */
export function useTeamResume(teamSessionId: string | null | undefined) {
  const { t } = useTranslation();
  const { refresh } = useTeamSnapshot(teamSessionId);
  const [resuming, setResuming] = useState(false);
  // A ref guards the second click that lands before React commits `resuming`.
  const inFlight = useRef(false);

  const resume = useCallback(async () => {
    if (!teamSessionId || inFlight.current) return;
    inFlight.current = true;
    setResuming(true);
    try {
      await api.teamResume(teamSessionId);
      await refresh();
    } catch (err) {
      const code = typeof err === "object" && err !== null && "code" in err ? err.code : undefined;
      const message = code === "TEAM_RUN_LIMIT_REACHED" || (err instanceof Error && err.message.includes("TEAM_RUN_LIMIT_REACHED"))
        ? t("team.runLimitPaused") : err instanceof Error ? err.message : String(err);
      useAppStore.getState().showToast(message, { variant: "error" });
    } finally {
      inFlight.current = false;
      setResuming(false);
    }
  }, [teamSessionId, refresh, t]);

  return { resuming, resume };
}
