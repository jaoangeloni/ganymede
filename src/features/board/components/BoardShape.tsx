import type { Box } from "../../../types";

export function ShapeSize({ box }: { box: Box }) {
  return (
    <span
      aria-hidden
      className="shape-size pointer-events-none absolute top-full left-1/2 mt-[calc(8px/var(--zoom))] -translate-x-1/2 rounded bg-primary whitespace-nowrap text-on-primary tabular-nums"
    >
      {box.w} × {box.h}
    </span>
  );
}

export function ShapeOutline({ box, z, scale }: { box: Box; z: number; scale: number }) {
  return (
    <div
      aria-hidden
      className="board-shape pointer-events-none absolute top-0 left-0 rounded-lg text-primary-ink"
      style={{ translate: `${box.x}px ${box.y}px`, width: box.w, height: box.h, zIndex: z, "--zoom": scale }}
    >
      <ShapeSize box={box} />
    </div>
  );
}
