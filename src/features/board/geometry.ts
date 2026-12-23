import type { BoardNote, BoardShape, Box, Pin, Point, Reference, Space, Viewport } from "../../types";
import { NOTE, PIN, pinHeight, restingTilt, SHAPE } from "./pins";

const LINK_MARGIN = 160;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const SCATTER = { side: 150, vary: 70, step: 22, stretch: 1.25, tilt: 2.4 };

export type Item = { id: string; x: number; y: number; w: number; h: number; angle: number } & (
  { kind: "pin"; source: Pin } | { kind: "note"; source: BoardNote } | { kind: "shape"; source: BoardShape }
);

export function itemLabel(item: Item, reference?: Reference) {
  if (item.kind === "pin") return reference?.title || reference?.alt || "Reference";
  if (item.kind === "note") return item.source.title || item.source.text.trim() || "Note";
  return "Rectangle";
}

export const cornerOf = ({ w, h }: Pick<Box, "w" | "h">) => `${Math.min(24, w / 4, h / 4)}px`;

export const radians = (angle: number) => (angle * Math.PI) / 180;

export function extentOf({ x, y, w, h, angle }: Pick<Item, "x" | "y" | "w" | "h" | "angle">) {
  const [c, s] = [Math.abs(Math.cos(radians(angle))), Math.abs(Math.sin(radians(angle)))];
  const [ex, ey] = [(w * c + h * s) / 2, (w * s + h * c) / 2];
  const [cx, cy] = [x + w / 2, y + h / 2];
  return { x0: cx - ex, y0: cy - ey, x1: cx + ex, y1: cy + ey };
}

export function overlaps(item: Item, { x, y, w, h }: Box) {
  const { x0, y0, x1, y1 } = extentOf(item);
  return x0 < x + w && x1 > x && y0 < y + h && y1 > y;
}

export function freePinCenter(ref: Reference, at: Point, area: Pick<Box, "w" | "h">, items: Item[]): Point {
  const padX = (PIN.w + PIN.gap) / 2;
  const padY = (pinHeight(PIN.w, ref) + PIN.gap) / 2;
  const occupied = items.map(extentOf);
  const fits = (x: number, y: number) =>
    !occupied.some((box) => x + padX > box.x0 && x - padX < box.x1 && y + padY > box.y0 && y - padY < box.y1);
  if (fits(at.x, at.y)) return at;

  const stepX = padX * 2 + PIN.gap;
  const stepY = padY * 2 + PIN.gap;
  const cols = Math.floor(Math.max(0, area.w / 2 - padX) / stepX);
  const rows = Math.floor(Math.max(0, area.h / 2 - padY) / stepY);
  let best: Point | undefined;
  let distance = Infinity;
  for (let row = -rows; row <= rows; row++) {
    for (let col = -cols; col <= cols; col++) {
      const dx = col * stepX;
      const dy = row * stepY;
      const cost = dx * dx + dy * dy;
      if (cost < distance && fits(at.x + dx, at.y + dy)) {
        best = { x: at.x + dx, y: at.y + dy };
        distance = cost;
      }
    }
  }
  if (best) return best;
  const bottom = occupied.reduce(
    (y, box) => (at.x + padX > box.x0 && at.x - padX < box.x1 ? Math.max(y, box.y1) : y),
    at.y,
  );
  return { x: at.x, y: bottom + padY + PIN.gap };
}

const noise = (seed: number) => {
  const value = Math.sin(seed) * 43758.5453;
  return value - Math.floor(value);
};

type Extent = ReturnType<typeof extentOf>;

function crowdOf(items: Item[]) {
  const cells = new Map<number, Extent[]>();
  const cellsOf = ({ x0, y0, x1, y1 }: Extent) => {
    const keys: number[] = [];
    for (let x = Math.floor((x0 - PIN.gap) / PIN.w); x * PIN.w < x1 + PIN.gap; x++)
      for (let y = Math.floor((y0 - PIN.gap) / PIN.w); y * PIN.w < y1 + PIN.gap; y++) keys.push(x * 1e5 + y);
    return keys;
  };
  const add = (box: Extent) => {
    for (const key of cellsOf(box)) cells.set(key, [...(cells.get(key) ?? []), box]);
  };
  const fits = ({ x0, y0, x1, y1 }: Extent) =>
    !cellsOf({ x0, y0, x1, y1 }).some((key) =>
      cells
        .get(key)
        ?.some(
          (box) => x1 + PIN.gap > box.x0 && x0 - PIN.gap < box.x1 && y1 + PIN.gap > box.y0 && y0 - PIN.gap < box.y1,
        ),
    );
  items.forEach((item) => add(extentOf(item)));
  return { add, fits };
}

export function scatterPins(refs: Reference[], at: Point, items: Item[]): Pin[] {
  const crowd = crowdOf(items.filter(({ kind }) => kind !== "shape"));

  return refs.map((ref, index) => {
    const random = (salt: number) => noise(at.x + at.y * 7 + index * 13 + salt);
    const square = pinHeight(PIN.w, ref) / PIN.w;
    const w = Math.round((SCATTER.side + SCATTER.vary * random(1)) / Math.sqrt(square));
    const h = pinHeight(w, ref);
    const angle = (random(2) - 0.5) * SCATTER.tilt;
    const turn = random(3) * 2 * Math.PI;

    for (let step = 0; ; step++) {
      const reach = SCATTER.step * Math.sqrt(step);
      const x = Math.round(at.x + reach * Math.cos(turn + step * GOLDEN_ANGLE) * SCATTER.stretch - w / 2);
      const y = Math.round(at.y + (reach * Math.sin(turn + step * GOLDEN_ANGLE)) / SCATTER.stretch - h / 2);
      const extent = extentOf({ x, y, w, h, angle });
      if (!crowd.fits(extent)) continue;
      crowd.add(extent);
      return { refId: ref.id, x, y, w, angle };
    }
  });
}

const spanOf = (a: Point, b: Point): Box => ({
  x: Math.round(Math.min(a.x, b.x)),
  y: Math.round(Math.min(a.y, b.y)),
  w: Math.round(Math.abs(b.x - a.x)),
  h: Math.round(Math.abs(b.y - a.y)),
});

export function frameOf(boxes: Box[]): Box {
  const x = Math.min(...boxes.map((box) => box.x)) - LINK_MARGIN;
  const y = Math.min(...boxes.map((box) => box.y)) - LINK_MARGIN;
  return {
    x,
    y,
    w: Math.max(...boxes.map((box) => box.x + box.w)) + LINK_MARGIN - x,
    h: Math.max(...boxes.map((box) => box.y + box.h)) + LINK_MARGIN - y,
  };
}

export function boardItems(
  { pins, notes = [], shapes = [], order = [] }: Pick<Space["board"], "pins" | "notes" | "shapes" | "order">,
  refs: Record<string, Reference>,
) {
  const items: Item[] = [
    ...pins
      .filter((pin) => refs[pin.refId])
      .map((pin): Item => ({
        ...pin,
        id: pin.refId,
        kind: "pin",
        h: pinHeight(pin.w, refs[pin.refId]),
        angle: restingTilt(pin.angle),
        source: pin,
      })),
    ...notes.map((note): Item => ({
      ...note,
      kind: "note",
      h: note.w,
      angle: 0,
      source: note,
    })),
    ...shapes.map((shape): Item => ({ ...shape, kind: "shape", angle: 0, source: shape })),
  ];

  const byId = new Map(items.map((item) => [item.id, item]));
  const stack = [...new Set([...order.filter((id) => byId.has(id)), ...byId.keys()])];
  const stacking = new Map(stack.map((id, i) => [id, i]));

  return {
    items: items.sort((a, b) => (a.id < b.id ? -1 : 1)),
    byId,
    stack,
    stacking,
  };
}

export const shapeAt = (center: Point): Box => ({
  x: Math.round(center.x - SHAPE.w / 2),
  y: Math.round(center.y - SHAPE.h / 2),
  w: SHAPE.w,
  h: SHAPE.h,
});

export function drawShape(from: Point, to: Point, { shiftKey, altKey }: Modifiers): Box {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const size = Math.max(Math.abs(dx), Math.abs(dy));
  const x = shiftKey ? size * (dx < 0 ? -1 : 1) : dx;
  const y = shiftKey ? size * (dy < 0 ? -1 : 1) : dy;
  const start = altKey ? { x: from.x - x, y: from.y - y } : from;
  return spanOf(start, { x: from.x + x, y: from.y + y });
}

export function marqueeHits(items: Item[], area: Box, view: Viewport): string[] {
  const { x, y, scale } = view;
  const world = { x: (area.x - x) / scale, y: (area.y - y) / scale, w: area.w / scale, h: area.h / scale };
  return items.flatMap((item) => (overlaps(item, world) ? [item.id] : []));
}

export const CORNERS = ["nw", "ne", "sw", "se"] as const;
export type Corner = (typeof CORNERS)[number];
type Modifiers = { shiftKey: boolean; altKey: boolean };

export function resizeItem(item: Item, corner: Corner, delta: Point, keys: Modifiers, ref?: Reference): Item {
  const west = corner.endsWith("w");
  const north = corner.startsWith("n");

  if (item.kind === "shape") {
    const factor = keys.altKey ? 2 : 1;
    let w = item.w + factor * delta.x * (west ? -1 : 1);
    let h = item.h + factor * delta.y * (north ? -1 : 1);

    if (keys.shiftKey) {
      const scaleX = w / item.w;
      const scaleY = h / item.h;
      const scale = Math.abs(scaleX - 1) >= Math.abs(scaleY - 1) ? scaleX : scaleY;
      const constrained = Math.max(scale, SHAPE.min / Math.min(item.w, item.h));
      w = item.w * constrained;
      h = item.h * constrained;
    }

    w = Math.round(Math.max(SHAPE.min, w));
    h = Math.round(Math.max(SHAPE.min, h));
    const x = item.x + (item.w - w) * (keys.altKey ? 0.5 : Number(west));
    const y = item.y + (item.h - h) * (keys.altKey ? 0.5 : Number(north));
    return { ...item, x: Math.round(x), y: Math.round(y), w, h };
  }

  const cos = Math.cos(radians(item.angle));
  const sin = Math.sin(radians(item.angle));
  const along = (delta.x * cos + delta.y * sin) * (west ? -1 : 1);
  const across = (-delta.x * sin + delta.y * cos) * (north ? -1 : 1);

  const min = item.kind === "pin" ? PIN.min : NOTE.min;
  const w = Math.round(Math.max(min, item.w + (along + (across * item.w) / item.h) / 2));
  const h = item.kind === "pin" ? pinHeight(w, ref) : w;
  const dw = (w - item.w) / 2;
  const dh = (h - item.h) / 2;
  const moveX = west ? -dw : dw;
  const moveY = north ? -dh : dh;
  const x = Math.round(item.x - dw + moveX * cos - moveY * sin);
  const y = Math.round(item.y - dh + moveX * sin + moveY * cos);
  return { ...item, x, y, w, h };
}
