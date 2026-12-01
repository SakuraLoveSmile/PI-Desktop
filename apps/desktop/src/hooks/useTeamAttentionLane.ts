/**
 * Which attention card, if any, this chat shows (SPEC §5.13, FD26, FD28).
 *
 * Review wins over paused and a running or finished team shows nothing, so the
 * lane never holds more than one card. The paused card reuses the strip's own
 * paused item (FD5, FD6) rather than re-deriving its hours and hint, because the
 * two surfaces must say the same sentence.
 */
import type { TeamLaunchReview, TeamSnapshot } from "@pi-desktop/shared";
import type { TaskRow } from "../lib/team-presentation";
import { teamAttentionItems } from "../lib/team-workbench";
import { useAppStore } from "../stores/app-store";
import { executionTeamId } from "./useTeamExecutionReview";
import { useTeamSnapshot } from "./useTeamSnapshot";

export type TeamAttentionCardView =
  | { kind: "review"; teamSessionId: string; memberCount: number }
  | { kind: "paused"; teamSessionId: string; hours?: number; extendHint: boolean };

/** The paused item depends on the snapshot alone; rows only feed the failed and overlap items. */
const NO_ROWS: readonly TaskRow[] = [];

/**
 * §5.13: the review card while a review waits, otherwise the paused card, otherwise
 * nothing. `pendingReview` is already scoped to this session by
 * `usePendingTeamExecutionReview`, so it is used as given.
 */
export function teamAttentionCardFor(
  snapshot: TeamSnapshot | null | undefined,
  pendingReview: TeamLaunchReview | null | undefined,
): TeamAttentionCardView | null {
  if (pendingReview) {
    return { kind: "review", teamSessionId: pendingReview.teamSessionId, memberCount: pendingReview.members.length };
  }
  if (!snapshot?.paused) return null;
  const paused = teamAttentionItems(snapshot, NO_ROWS, { refreshFailed: false })
    .find((item) => item.kind === "paused");
  return { kind: "paused", teamSessionId: snapshot.teamSessionId, hours: paused?.hours, extendHint: paused?.extendHint === true };
}

/**
 * The lane for the session on screen. A reading window is not the live turn, so the
 * lane stands down there (`enabled`), exactly as the review lookup does.
 */
export function useTeamAttentionLane(
  sessionId: string | undefined,
  pendingReview: TeamLaunchReview | undefined,
  enabled = true,
): TeamAttentionCardView | null {
  const session = useAppStore((state) => state.sessions.find((candidate) => candidate.id === sessionId));
  const checkpoint = useAppStore((state) => (sessionId ? state.planCheckpoints[sessionId] : undefined));
  const teamSessionId = enabled ? executionTeamId(session, checkpoint) : undefined;
  const { snapshot } = useTeamSnapshot(teamSessionId);
  return teamAttentionCardFor(snapshot, pendingReview);
}
