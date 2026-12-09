import { hasImageSize } from "../../lib/library";
import type { BoardShape, Pin, Point, Reference } from "../../types";

export const PIN = { w: 220, min: 40, gap: 16, frame: 15 };
export const NOTE = { w: 200, min: 150, fold: 0.11, fontSize: 14 };
export const SHAPE = { w: 240, h: 160, min: 24 };
export const SHAPE_COLORS = {
  indigo: "var(--primary-ink)",
  yellow: "var(--secondary)",
  green: "#3f9b6e",
  red: "var(--danger)",
  gray: "var(--muted)",
};
export type ShapeColor = keyof typeof SHAPE_COLORS;
export const shapeColor = (shape: BoardShape) => SHAPE_COLORS[shape.color ?? "indigo"];

const TILT = { min: 0.3, max: 1.2 };

const ratioOf = (ref: Reference | undefined) => (ref && hasImageSize(ref) ? ref.height / ref.width : 1);

export const pinHeight = (w: number, ref: Reference | undefined) => (w - 2 * PIN.frame) * ratioOf(ref) + 2 * PIN.frame;

const tiltOf = (seed: number) =>
  Math.round((Math.sign(seed - 0.5) || 1) * (TILT.min + Math.abs(seed - 0.5) * 2 * (TILT.max - TILT.min)) * 10) / 10;

export const restingTilt = (angle: number | undefined) => Math.max(-TILT.max, Math.min(TILT.max, angle ?? 0));

export function tiltFromId(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return tiltOf(((hash ^ (hash >>> 16)) >>> 0) / 4294967296);
}

export const landing = () => tiltOf(Math.random());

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
