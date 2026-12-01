import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { SessionThinkingLevel } from "@pi-desktop/shared";

const SLIDER_KEYS = new Set([
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
  "Home", "End", "PageUp", "PageDown", "Enter",
]);

type Props = {
  levels: readonly SessionThinkingLevel[];
  level: string;
  label: string;
  offLabel?: string;
  commit: (level: SessionThinkingLevel) => Promise<boolean>;
};

/** Map the real provider ladder to the blue-to-violet effort scale. */
export function effortColor(levels: readonly SessionThinkingLevel[], level: string) {
  const index = levels.findIndex((candidate) => candidate === level);
  if (index < 0 || level === "off" || level === "omit") return "var(--ds-text-muted)";
  const fraction = index / Math.max(1, levels.length - 1);
  const violet = Math.max(0, (fraction * 3 - 1) / 2) * 100;
  return `color-mix(in srgb, var(--effort-blue), var(--effort-value-violet) ${violet}%)`;
}

/** Native input owns interaction; the decorative thumb owns visual motion. */
export function ThinkingLevelSlider({ levels, level, label, offLabel, commit }: Props) {
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const pointer = useRef<{ id: number; x: number } | null>(null);
  const request = useRef(0);
  const confirmedIndex = Math.max(0, levels.findIndex((candidate) => candidate === level));
  const index = pendingIndex ?? confirmedIndex;

  useEffect(() => () => { request.current += 1; }, []);

  const select = (next: number) => {
    const target = levels[next];
    if (!target || next === index) return;
    setPendingIndex(next);
    const revision = ++request.current;
    // The controller owns error reporting and serial persistence. Only the
    // latest request may roll back this optimistic visual selection; older
    // completions must not snap a newer click back to a stale level.
    void commit(target).then(() => {
      if (request.current === revision) setPendingIndex(null);
    });
  };
  const finishPointer = () => {
    pointer.current = null;
    setDragging(false);
  };

  const position = index / Math.max(1, levels.length - 1);
  const energy = Math.max(0, (position * 3 - 1) / 2);
  const selected = levels[index] ?? level;
  const hasEffort = selected !== "off" && selected !== "omit";
  const starProgress = levels.length === 2 ? position : Math.max(0, index - 1) / Math.max(1, levels.length - 2);
  const starCount = hasEffort ? Math.ceil(22 * starProgress) : 0;
  return <div
    className="composer-thinking-slider"
    data-dragging={dragging ? "true" : undefined}
    style={{
      "--effort-stop": `calc(14px + ${position} * (100% - 28px))`,
      "--effort-energy": hasEffort ? energy : 0,
      "--effort-color": effortColor(levels, selected),
      "--star-duration": `${2 / Math.max(0.55, position * 3 - 1)}s`,
    } as CSSProperties}
  >
    <div className="composer-model-thinking-title" aria-hidden="true">
      <span>{label}</span><b>{selected === "off" ? offLabel ?? selected : selected}</b>
    </div>
    <div className="composer-thinking-rail">
      <span className="composer-effort-fill" aria-hidden="true">
        {energy > 0 && hasEffort && <span className="composer-effort-nebula" />}
        {Array.from({ length: starCount }, (_, star) => (
          <span key={star} className="composer-effort-star" style={{
            opacity: Math.min(1, (starProgress - star / 22) / 0.22),
            top: `${8 + (star * 5 % 22) * 4}%`,
            animationDelay: `${-2 * ((0.3 + star * 0.618034) % 1)}s`,
          }} />
        ))}
      </span>
      <div className="composer-thinking-dots" aria-hidden="true">
        {levels.map((candidate, stop) => <span key={candidate} data-level={candidate}
          data-filled={stop < index || undefined}
          className={`composer-thinking-dot ${index === stop ? "active" : ""}`} />)}
      </div>
      <span className="composer-thinking-thumb" aria-hidden="true" />
      <input
        type="range"
        className="composer-thinking-range"
        min={0} max={levels.length - 1} step={1} value={index}
        aria-label={label} aria-valuetext={levels[index] ?? level}
        onChange={(event) => select(Number(event.target.value))}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          pointer.current = { id: event.pointerId, x: event.clientX };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const origin = pointer.current;
          if (origin?.id === event.pointerId && Math.abs(event.clientX - origin.x) > 3) setDragging(true);
        }}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onLostPointerCapture={finishPointer}
        onKeyDown={(event) => {
          if (SLIDER_KEYS.has(event.key)) event.stopPropagation();
        }}
      />
    </div>
  </div>;
}
