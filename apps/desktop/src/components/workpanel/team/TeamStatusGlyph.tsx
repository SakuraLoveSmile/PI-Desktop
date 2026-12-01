import { useTranslation } from "react-i18next";
import {
  IconCircle,
  IconCircleCheck,
  IconCircleDashed,
  IconCirclePause,
  IconCircleSlash,
  IconCircleX,
} from "../../icons";
import { taskStateLabelKey, type TaskVisualState, type TeamMemberVisualPhase } from "../../../lib/team-presentation";
import "../../../styles/team-status-glyph.css";

/** The one Team status glyph: task rows, dispatch cards, the rail and both tab headers draw it (SPEC §3.2). */
export type TeamGlyphState = TaskVisualState | "paused";

/** A member phase reads through the same six states; idle and provisioning are a plain pending circle. */
export function glyphStateForMemberPhase(phase: TeamMemberVisualPhase): TeamGlyphState {
  if (phase === "running") return "in_progress";
  if (phase === "paused" || phase === "failed" || phase === "completed") return phase;
  return "pending";
}

export function TeamStatusGlyph({ state, size = 16, decorative = false, testId }: {
  state: TeamGlyphState;
  size?: 12 | 16;
  /** True where adjacent text already says the same thing, so a reader hears it once. */
  decorative?: boolean;
  /** Where SPEC §7.1 gives this particular glyph its own hook. */
  testId?: string;
}) {
  const { t } = useTranslation();
  const name = state === "paused" ? t("team.pausedBadge") : t(taskStateLabelKey(state));
  const glyph = state === "completed" ? <IconCircleCheck size={size} />
    : state === "failed" ? <IconCircleX size={size} />
    : state === "blocked" ? <IconCircleDashed size={size} />
    : state === "cancelled" ? <IconCircleSlash size={size} />
    : state === "paused" ? <IconCirclePause size={size} />
    : state === "pending" ? <IconCircle size={size} /> : null;
  return (
    <span
      className="team-glyph"
      data-team-glyph
      data-state={state}
      data-testid={testId}
      title={decorative ? undefined : name}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative ? true : undefined}
    >
      {state === "in_progress" ? <span className="team-glyph-spin" /> : glyph}
    </span>
  );
}
