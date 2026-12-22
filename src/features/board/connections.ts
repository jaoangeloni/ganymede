import type { BoardLink, Point, Side } from "../../types";
import { extentOf, radians, type Item } from "./geometry";

const NORMALS: Record<Side, Point> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

export const CONNECTION_SIDES = ["top", "right", "bottom", "left"] as const satisfies readonly Side[];

export const ARROW_HEAD = 9;

export interface Linking {
  from: string;
  side: Side;
  to: LinkTarget | null;
  at: Point;
}

export interface LinkTarget {
  id: string;
  side: Side;
}

const center = ({ x, y, w, h }: Item): Point => ({ x: x + w / 2, y: y + h / 2 });
const shift = (p: Point, d: Point, k: number): Point => ({ x: p.x + d.x * k, y: p.y + d.y * k });
const rotate = ({ x, y }: Point, angle: number): Point => {
  const [c, s] = [Math.cos(radians(angle)), Math.sin(radians(angle))];
  return { x: x * c - y * s, y: x * s + y * c };
};
const localPoint = (item: Item, p: Point) => {
  const at = center(item);
  return rotate({ x: p.x - at.x, y: p.y - at.y }, -item.angle);
};
const xy = ({ x, y }: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function facingSide(item: Item, other: Item): Side {
  const { x, y } = localPoint(item, center(other));
  if (Math.abs(x) / item.w >= Math.abs(y) / item.h) return x >= 0 ? "right" : "left";
  return y >= 0 ? "bottom" : "top";
}

export function anchorLink(link: BoardLink, from: Item, to: Item): BoardLink {
  return {
    ...link,
    fromSide: link.fromSide ?? facingSide(from, to),
    toSide: link.toSide ?? facingSide(to, from),
  };
}

function port(item: Item, side: Side) {
  const n = NORMALS[side];
  const point = rotate({ x: (n.x * item.w) / 2, y: (n.y * item.h) / 2 }, item.angle);
  return { at: shift(center(item), point, 1), normal: rotate(n, item.angle) };
}

export function edgeAt(item: Item, pointer: Point) {
  const p = localPoint(item, pointer);
  const [w, h] = [item.w / 2, item.h / 2];
  let closest: { side: Side; distance: number } | undefined;
  for (const side of CONNECTION_SIDES) {
    const n = NORMALS[side];
    const x = n.x ? n.x * w : Math.min(w, Math.max(-w, p.x));
    const y = n.y ? n.y * h : Math.min(h, Math.max(-h, p.y));
    const distance = Math.hypot(x - p.x, y - p.y);
    if (!closest || distance < closest.distance) {
      closest = { side, distance };
    }
  }
  return closest;
}

function crossesItem(item: Item, from: Point, to: Point) {
  const a = localPoint(item, from);
  const b = localPoint(item, to);
  let enter = 0;
  let leave = 1;
  for (const [start, end, half] of [
    [a.x, b.x, item.w / 2],
    [a.y, b.y, item.h / 2],
  ]) {
    if (start === end) {
      if (Math.abs(start) >= half) return false;
      continue;
    }
    const low = (-half - start) / (end - start);
    const high = (half - start) / (end - start);
    enter = Math.max(enter, Math.min(low, high));
    leave = Math.min(leave, Math.max(low, high));
  }
  return enter < leave;
}

function straightened(points: Point[]) {
  const route: Point[] = [];
  for (const point of points) {
    while (route.length > 1) {
      const a = route[route.length - 2];
      const b = route[route.length - 1];
      if (Math.abs((b.x - a.x) * (point.y - b.y) - (b.y - a.y) * (point.x - b.x)) > 0.001) break;
      route.pop();
    }
    route.push(point);
  }
  return route;
}

function routeAround(items: [Item, Item], start: Point, a: Point, b: Point, end: Point, clearance: number) {
  const hits = (p: Point, q: Point) => items.some((item) => crossesItem(item, p, q));
  let previous = start;
  let blocked = false;
  for (let step = 1; step <= 12 && !blocked; step++) {
    const t = step / 12;
    const u = 1 - t;
    const p = { x: 0, y: 0 };
    for (const axis of ["x", "y"] as const)
      p[axis] = u ** 3 * start[axis] + 3 * u ** 2 * t * a[axis] + 3 * u * t ** 2 * b[axis] + t ** 3 * end[axis];
    blocked = hits(previous, p);
    previous = p;
  }
  if (!blocked) return undefined;
  const boxes = items.map(extentOf);
  const lanes = [
    ["x", Math.min(...boxes.map((box) => box.x0)) - clearance],
    ["x", Math.max(...boxes.map((box) => box.x1)) + clearance],
    ["y", Math.min(...boxes.map((box) => box.y0)) - clearance],
    ["y", Math.max(...boxes.map((box) => box.y1)) + clearance],
  ] as const;
  const routes = lanes.map(([axis, value]) =>
    straightened([start, a, { ...a, [axis]: value }, { ...b, [axis]: value }, b, end]),
  );
  const length = (points: Point[]) => points.slice(1).reduce((sum, point, i) => sum + distance(point, points[i]), 0);
  const outward = (port: Point, control: Point, next: Point) =>
    (next.x - port.x) * (control.x - port.x) + (next.y - port.y) * (control.y - port.y) > 0;
  const route = routes
    .filter(
      (points) =>
        outward(start, a, points[1]) &&
        outward(end, b, points[points.length - 2]) &&
        points.slice(1).every((point, i) => !hits(points[i], point)),
    )
    .sort((first, second) => length(first) - length(second))[0];
  if (!route) return undefined;

  const shaft = `M${xy(start)} ${route
    .slice(1, -1)
    .map((point, i) => {
      const before = route[i];
      const after = route[i + 2];
      const radius = Math.min(clearance / 2, distance(before, point) * 0.4, distance(after, point) * 0.4);
      return `L${rounded(before, point, after, radius)}`;
    })
    .join(" ")} L${xy(end)}`;
  let longest = 0;
  let middle = start;
  for (const [i, point] of route.slice(1).entries()) {
    const previous = route[i];
    const span = distance(previous, point);
    if (span <= longest) continue;
    longest = span;
    middle = { x: (previous.x + point.x) / 2, y: (previous.y + point.y) / 2 };
  }
  return { shaft, middle };
}

function rounded(before: Point, point: Point, after: Point, radius: number) {
  const toward = (other: Point) =>
    xy(shift(point, { x: other.x - point.x, y: other.y - point.y }, radius / (distance(point, other) || 1)));
  return `${toward(before)} Q${xy(point)} ${toward(after)}`;
}

export function connectionPaths(
  from: Item,
  to: Item | Point,
  head: number,
  fromSide: Side = "right",
  toSide: Side = "left",
) {
  const target = "id" in to ? to : null;
  const source = port(from, fromSide);
  const destination = target ? port(target, toSide) : null;
  const start = shift(source.at, source.normal, head * 0.22);
  const end = destination ? shift(destination.at, destination.normal, head * 0.22) : to;
  const bend = Math.min(116, Math.hypot(end.x - start.x, end.y - start.y) * 0.55);
  const a = shift(start, source.normal, bend);
  const back = destination?.normal ?? { x: a.x - end.x, y: a.y - end.y };
  const length = Math.hypot(back.x, back.y) || 1;
  const unit = { x: back.x / length, y: back.y / length };
  const base = shift(end, unit, head);
  const b = shift(base, unit, bend * 0.65);
  const across = { x: -unit.y, y: unit.x };
  const [left, right] = [shift(base, across, head * 0.54), shift(base, across, -head * 0.54)];
  const radius = head * 0.26;
  const route = (target && routeAround([from, target], start, a, b, base, head * 2.5)) || {
    shaft: `M${xy(start)} C${xy(a)} ${xy(b)} ${xy(base)}`,
    middle: { x: (start.x + 3 * (a.x + b.x) + base.x) / 8, y: (start.y + 3 * (a.y + b.y) + base.y) / 8 },
  };
  return {
    ...route,
    arrow: `M${rounded(right, end, left, radius)} L${rounded(end, left, right, radius)} L${rounded(left, right, end, radius)} Z`,
    anchor: destination?.at,
  };
}
