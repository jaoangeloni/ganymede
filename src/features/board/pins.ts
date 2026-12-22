import { hasImageSize } from "../../lib/library";
import type { BoardShape, Pin, Point, Reference } from "../../types";

export const PIN = { w: 220, min: 40, gap: 16, frame: 15 };
export const NOTE = { w: 200, min: 150, fold: 0.11, fontSize: 14, fontRange: { min: 12, max: 32, step: 2 } };
export const SHAPE = { w: 240, h: 160, min: 24 };
export const SHAPE_COLORS = {
  blue: "var(--shape-blue)",
  yellow: "var(--shape-yellow)",
  green: "var(--shape-green)",
  red: "var(--shape-red)",
  gray: "var(--shape-gray)",
};
export type ShapeColor = keyof typeof SHAPE_COLORS;
export const shapeColor = (shape: BoardShape) => SHAPE_COLORS[shape.color ?? "blue"];

const MAX_TILT = 1.2;

const ratioOf = (ref: Reference | undefined) => (ref && hasImageSize(ref) ? ref.height / ref.width : 1);

export const pinHeight = (w: number, ref: Reference | undefined) => (w - 2 * PIN.frame) * ratioOf(ref) + 2 * PIN.frame;

export const restingTilt = (angle: number | undefined) => Math.max(-MAX_TILT, Math.min(MAX_TILT, angle ?? 0));

export function pinGrid(refs: Reference[], at: Point): Pin[] {
  if (!refs.length) return [];

  const cols = Math.ceil(Math.sqrt(refs.length));
  const rows: Reference[][] = [];
  for (let i = 0; i < refs.length; i += cols) rows.push(refs.slice(i, i + cols));

  const heights = rows.map((row) => Math.max(...row.map((ref) => pinHeight(PIN.w, ref))));
  const width = cols * PIN.w + (cols - 1) * PIN.gap;
  const height = heights.reduce((sum, rowHeight) => sum + rowHeight + PIN.gap, -PIN.gap);
  let y = at.y - height / 2;

  return rows.flatMap((row, index) => {
    const top = y;
    y += heights[index] + PIN.gap;
    return row.map((ref, column) => ({
      refId: ref.id,
      x: Math.round(at.x - width / 2 + column * (PIN.w + PIN.gap)),
      y: Math.round(top),
      w: PIN.w,
    }));
  });
}

export type Restack = "front" | "forward" | "backward" | "back";

export function restack(order: string[], ids: string[], how: Restack): string[] {
  const picked = new Set(ids);
  if (how === "front" || how === "back") {
    const moved = order.filter((id) => picked.has(id));
    const kept = order.filter((id) => !picked.has(id));
    return how === "front" ? [...kept, ...moved] : [...moved, ...kept];
  }

  const next = [...order];
  const swap = (i: number, j: number) => ([next[i], next[j]] = [next[j], next[i]]);
  if (how === "forward") {
    for (let i = next.length - 2; i >= 0; i--) if (picked.has(next[i]) && !picked.has(next[i + 1])) swap(i, i + 1);
  } else {
    for (let i = 1; i < next.length; i++) if (picked.has(next[i]) && !picked.has(next[i - 1])) swap(i, i - 1);
  }
  return next;
}
