import type { Box, Point } from "../../../types";

export function SizeLabel({ box, position }: { box: Box; position: Point }) {
  return (
    <span
      aria-hidden
      className="floating-panel pointer-events-none absolute z-30 -translate-x-1/2 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap tabular-nums"
      style={{
        left: `clamp(calc(var(--left) + 3.5rem), ${position.x}px, calc(100% - var(--right) - 3rem))`,
        top: `min(${position.y + 12}px, calc(100% - 2.5rem))`,
      }}
    >
      {Math.round(box.w)} <span className="text-muted">×</span> {Math.round(box.h)}
    </span>
  );
}
