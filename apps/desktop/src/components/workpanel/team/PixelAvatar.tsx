/**
 * The Expert Team identicon (SPEC §0): a 5x5 mirrored pixel block whose hue and
 * filled cells come from the member's routing handle, drawn at the sizes the
 * frames use. This is the style the design package draws, so a frame and the
 * app show the same avatar for the same handle.
 */

const GRID = 5;

export type Identicon = { hue: number; cells: ReadonlyArray<readonly [number, number]> };

/** The canvas generator, expression for expression: a changed step here changes every avatar. */
export function identiconFor(seed: string): Identicon {
  let hash = 7;
  for (const character of seed) hash = (hash * 131 + character.charCodeAt(0)) >>> 0;
  const hue = hash % 360;
  const cells: Array<[number, number]> = [];
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < Math.ceil(GRID / 2); x += 1) {
      hash = (hash * 1103515245 + 12345) >>> 0;
      if (((hash >>> 16) & 1) === 0) continue;
      cells.push([x, y]);
      if (x < GRID - 1 - x) cells.push([GRID - 1 - x, y]);
    }
  }
  return { hue, cells };
}

export function PixelAvatar({ seed, size = 20 }: {
  /** The member's routing handle: the same string the design package seeds with. */
  seed: string;
  size?: 12 | 14 | 16 | 20 | 24 | 32 | 48;
}) {
  const { hue, cells } = identiconFor(seed);
  return (
    <svg
      className="team-pixel-avatar"
      viewBox={`-1 -1 ${GRID + 2} ${GRID + 2}`}
      role="presentation"
      aria-hidden="true"
      style={{
        width: `calc(${size}px * var(--font-scale))`,
        height: `calc(${size}px * var(--font-scale))`,
        borderRadius: "var(--radius-3xs)",
        background: `hsl(${hue} 38% 30%)`,
        fill: `hsl(${hue} 75% 74%)`,
      }}
    >
      {cells.map(([x, y]) => <rect key={`${x}:${y}`} x={x} y={y} width={1} height={1} />)}
    </svg>
  );
}
