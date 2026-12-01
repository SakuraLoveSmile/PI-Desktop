/**
 * The confirm-the-team container (SPEC §4.6, FD13, FD18): the Host calls, the
 * revision and generation guards that keep a stale response from replacing a
 * newer proposal, and the provider catalog the route popover needs. The view it
 * renders is presentational, so the fidelity harness can draw the frames from a
 * fixture without the Host.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  TeamExecutionDecision,
  TeamLaunchReview,
  TeamLaunchReviewMember,
  TeamLaunchReviewSelectionUpdate,
} from "@pi-desktop/shared";
import { sessionThinkingMenuLevels } from "@pi-desktop/shared";
import { composerModelDisplayName } from "../../lib/composer-models";
import { teamWorkPanelTab } from "../../lib/work-panel-tabs";
import { thinkingProviderForModel } from "../../features/chat/composer/model";
import { isSubagentModelProvider } from "../settings/subagent-models";
import { api } from "../../lib/api";
import { useAppStore } from "../../stores/app-store";
import { TeamReviewView, type TeamReviewProviderOption } from "./team/TeamReviewView";

export type TeamLaunchReviewPanelProps = {
  teamSessionId: string;
  review: TeamLaunchReview;
  decision?: TeamExecutionDecision | null;
  onReviewChanged?: () => void;
  /**
   * W-HDR-PANO. TeamPanel does not forward it yet, so the container opens the panorama
   * itself with the same navigation the panel surface uses; pass it and this steps aside.
   */
  onOpenPanorama?: () => void;
  /** W-HDR-MORE → 刷新. Defaults to `onReviewChanged`, which reloads the snapshot. */
  onRefresh?: () => void;
};

export function TeamLaunchReviewPanel({
  teamSessionId, review, decision, onReviewChanged, onOpenPanorama, onRefresh,
}: TeamLaunchReviewPanelProps) {
  const { t } = useTranslation();
  const providers = useAppStore((state) => state.providers);
  const catalogs = useAppStore((state) => state.providerModels);
  const activeSessionId = useAppStore((state) => state.activeSessionId);
  const openWorkPanelTabForSession = useAppStore((state) => state.openWorkPanelTabForSession);
  const providerOptions = useMemo<TeamReviewProviderOption[]>(() => providers
    .filter((provider) => isSubagentModelProvider(provider) && provider.models.length > 0)
    .map((provider) => ({
      id: provider.id,
      label: provider.name || provider.id,
      models: provider.models.map((model) => ({ id: model.id, label: model.alias?.trim() || model.id })),
    })), [providers]);
  const thinkingLevelsFor = useCallback((selection: TeamLaunchReviewMember["selection"]) => {
    const provider = providers.find((candidate) => candidate.id === selection.providerId);
    const effective = thinkingProviderForModel(provider, selection.modelId, catalogs?.[selection.providerId]);
    return sessionThinkingMenuLevels(effective?.supportsReasoning ? effective.supportedThinkingLevels : ["off"]);
  }, [providers, catalogs]);
  /** FD13: the chip shows the name the Composer shows for that model. */
  const modelLabel = useCallback((providerId: string, modelId: string) =>
    composerModelDisplayName(providers.find((candidate) => candidate.id === providerId), modelId),
  [providers]);

  const identity = `${teamSessionId}:${review.reviewId}`;
  const identityRef = useRef(identity);
  identityRef.current = identity;
  const generationRef = useRef(0);
  const latestReviewRef = useRef(review);
  const [activeReview, setActiveReview] = useState(review);
  const [members, setMembers] = useState<TeamLaunchReviewMember[]>(review.members);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [routeError, setRouteError] = useState<{ name: string; message: string } | null>(null);
  const [conflictedRevision, setConflictedRevision] = useState<number | null>(null);

  useEffect(() => {
    const identityChanged = latestReviewRef.current.reviewId !== review.reviewId ||
      latestReviewRef.current.teamSessionId !== teamSessionId;
    if (identityChanged) {
      generationRef.current += 1;
      latestReviewRef.current = review;
      setActiveReview(review);
      setMembers(review.members);
      setSaving(false);
      setConfirming(false);
      setCancelling(false);
      setError(null);
      setRouteError(null);
      setConflictedRevision(null);
      return;
    }
    if (review.revision > latestReviewRef.current.revision) {
      latestReviewRef.current = review;
      setActiveReview(review);
      setMembers(review.members);
      setError(null);
      setConflictedRevision(null);
    }
  }, [identity, review, teamSessionId]);

  const isPending = activeReview.status === "pending";
  const awaitingConflictRefresh = conflictedRevision !== null &&
    activeReview.revision <= conflictedRevision;

  const isCurrentRequest = useCallback(
    (requestIdentity: string, generation: number) =>
      identityRef.current === requestIdentity && generationRef.current === generation,
    [],
  );

  const applyReview = useCallback((nextReview: TeamLaunchReview) => {
    latestReviewRef.current = nextReview;
    setActiveReview(nextReview);
    setMembers(nextReview.members);
  }, []);

  const handleSelectionChange = useCallback(
    async (name: string, updates: Partial<TeamLaunchReviewMember["selection"]>) => {
      if (!isPending || saving || awaitingConflictRefresh) return;

      const requestIdentity = identity;
      const requestGeneration = generationRef.current;
      const baseReview = latestReviewRef.current;

      const nextMembers = members.map((m) => {
        if (m.name !== name) return m;
        const selection = { ...m.selection, ...updates };
        if (selection.providerId !== m.selection.providerId || selection.modelId !== m.selection.modelId) {
          const levels = thinkingLevelsFor(selection);
          if (!levels.includes(selection.thinkingLevel)) {
            selection.thinkingLevel = levels.find((level) => level !== "omit") ?? "off";
          }
        }
        return { ...m, selection };
      });

      setMembers(nextMembers);
      setSaving(true);
      setError(null);
      setRouteError(null);

      const selectionsPayload: TeamLaunchReviewSelectionUpdate[] = nextMembers.filter((m) => m.name === name).map((m) => ({
        name: m.name,
        providerId: m.selection.providerId,
        modelId: m.selection.modelId,
        thinkingLevel: m.selection.thinkingLevel,
      }));

      try {
        const response = await api.updateTeamLaunchReview(
          teamSessionId,
          baseReview.reviewId,
          baseReview.revision,
          selectionsPayload,
        );
        if (!isCurrentRequest(requestIdentity, requestGeneration)) return;
        applyReview(response.review);
        onReviewChanged?.();
      } catch (err) {
        if (!isCurrentRequest(requestIdentity, requestGeneration)) return;
        setMembers(latestReviewRef.current.members);
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("TEAM_REVIEW_REVISION_CONFLICT") || msg.includes("conflict")) {
          setConflictedRevision(baseReview.revision);
          setError(t("team.review.conflict"));
          onReviewChanged?.();
        } else if (msg.includes("TEAM_MODEL_SELECTION_INVALID")) {
          setRouteError({ name, message: t("team.review.invalidRoute") });
        } else {
          setError(msg);
        }
      } finally {
        if (isCurrentRequest(requestIdentity, requestGeneration)) setSaving(false);
      }
    },
    [isPending, saving, awaitingConflictRefresh, members, teamSessionId, identity, onReviewChanged, t, isCurrentRequest, applyReview, thinkingLevelsFor],
  );

  const handleConfirm = async () => {
    if (!isPending || confirming || saving || cancelling || awaitingConflictRefresh) return;
    const requestIdentity = identity;
    const requestGeneration = generationRef.current;
    const baseReview = latestReviewRef.current;
    setConfirming(true);
    setError(null);
    try {
      const response = await api.confirmTeamLaunchReview(
        teamSessionId,
        baseReview.reviewId,
        baseReview.revision,
      );
      if (!isCurrentRequest(requestIdentity, requestGeneration)) return;
      applyReview(response.review);
      onReviewChanged?.();
    } catch (err) {
      if (!isCurrentRequest(requestIdentity, requestGeneration)) return;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("TEAM_REVIEW_REVISION_CONFLICT") || msg.includes("conflict")) {
        setConflictedRevision(baseReview.revision);
        setError(t("team.review.conflict"));
        onReviewChanged?.();
      } else {
        setError(msg);
      }
    } finally {
      if (isCurrentRequest(requestIdentity, requestGeneration)) setConfirming(false);
    }
  };

  const handleCancel = async () => {
    if (!isPending || cancelling || saving || confirming || awaitingConflictRefresh) return;
    const requestIdentity = identity;
    const requestGeneration = generationRef.current;
    const baseReview = latestReviewRef.current;
    setCancelling(true);
    setError(null);
    try {
      const response = await api.cancelTeamLaunchReview(
        teamSessionId,
        baseReview.reviewId,
        baseReview.revision,
      );
      if (!isCurrentRequest(requestIdentity, requestGeneration)) return;
      applyReview(response.review);
      onReviewChanged?.();
    } catch (err) {
      if (!isCurrentRequest(requestIdentity, requestGeneration)) return;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("TEAM_REVIEW_REVISION_CONFLICT") || msg.includes("conflict")) {
        setConflictedRevision(baseReview.revision);
        setError(t("team.review.conflict"));
        onReviewChanged?.();
      } else {
        setError(msg);
      }
    } finally {
      if (isCurrentRequest(requestIdentity, requestGeneration)) setCancelling(false);
    }
  };

  const reviewDecision = decision?.leadTurnId === activeReview.leadTurnId ? decision : null;
  const coordinationError = reviewDecision?.coordinationError
    ? t("team.review.coordinationError", {
      stage: t(`team.review.coordinationStage.${reviewDecision.coordinationError.stage}`),
      message: reviewDecision.coordinationError.message,
    })
    : null;
  const errors = [error, coordinationError].filter((line): line is string => Boolean(line));

  return (
    <TeamReviewView
      members={members}
      pending={isPending}
      reason={reviewDecision?.reason || null}
      errors={errors}
      routeError={routeError}
      saving={saving}
      confirming={confirming}
      cancelling={cancelling}
      blocked={awaitingConflictRefresh}
      providers={providerOptions}
      thinkingLevelsFor={thinkingLevelsFor}
      modelLabel={modelLabel}
      onSelect={handleSelectionChange}
      onConfirm={() => void handleConfirm()}
      onCancel={() => void handleCancel()}
      onOpenPanorama={onOpenPanorama ?? (() => {
        if (activeSessionId) {
          openWorkPanelTabForSession(activeSessionId, teamWorkPanelTab(teamSessionId, { kind: "panorama" }));
        }
      })}
      onRefresh={onRefresh ?? onReviewChanged ?? (() => {})}
    />
  );
}
