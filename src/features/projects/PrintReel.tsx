import { memo, useState } from "react";
import { Picture } from "../../components/Picture";
import type { Reference, Space } from "../../types";

const HEIGHT = 216;
const GAP = 5;
const COLUMNS = 44;
const WIDTHS = [34, 44, 56];
const MAX_IMAGES = 160;
const SPEED = 16;

type Tile = { height: number; reference: Reference };

function generator(seed: number) {
  let state = Math.floor(seed * 2 ** 32);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function shuffled<T>(items: T[], random: () => number) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const PrintReel = memo(function PrintReel({
  spaces,
  refs,
}: {
  spaces: Space[];
  refs: Record<string, Reference>;
}) {
  const [seed] = useState(Math.random);
  const random = generator(seed);
  const pinned = [...new Set(spaces.flatMap((space) => space.board.pins.map((pin) => pin.refId)))];
  const images = shuffled(
    pinned.flatMap((id) => refs[id] ?? []),
    random,
  ).slice(0, MAX_IMAGES);
  if (!images.length) return null;
  let queue: Reference[] = [];
  const nextImage = () => {
    if (!queue.length) queue = shuffled(images, random);
    return queue.pop()!;
  };

  const columns = Array.from({ length: COLUMNS }, () => {
    const width = WIDTHS[Math.floor(random() * WIDTHS.length)];
    const offset = Math.round(random() * 40);
    const tiles: Tile[] = [];
    for (let filled = -offset; filled < HEIGHT;) {
      const reference = nextImage();
      const ratio = reference.width / reference.height || 1;
      const height = Math.round(width / Math.min(1.7, Math.max(0.6, ratio)));
      tiles.push({ height, reference });
      filled += height + GAP;
    }
    return { width, offset, tiles };
  });
  const span = columns.reduce((sum, column) => sum + column.width + GAP, 0);
  const duration = (span / SPEED) * 1000;

  return (
    <div aria-hidden className="mb-8 overflow-hidden rounded-xl" style={{ height: HEIGHT }}>
      <div
        className="print-reel flex w-max items-start"
        style={{ "--reel-ms": `${Math.round(duration)}ms`, animationDelay: `${-Math.round(seed * duration)}ms` }}
      >
        {[...columns, ...columns].map((column, index) => (
          <div
            key={index}
            className="flex shrink-0 flex-col"
            style={{ width: column.width, marginTop: -column.offset, marginRight: GAP, gap: GAP }}
          >
            {column.tiles.map((tile, row) => (
              <span
                key={row}
                className="relative shrink-0 overflow-hidden rounded-sm bg-skeleton"
                style={{ height: tile.height }}
              >
                <Picture reference={tile.reference} sharp={false} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
});
