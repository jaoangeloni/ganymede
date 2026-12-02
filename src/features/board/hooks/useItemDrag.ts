import { useEffect, useRef, useState, type RefObject } from "react";
import { reduceMotion } from "../../../lib/platform";
import type { Reference } from "../../../types";
import type { TrashState } from "../components/BoardFeedback";
import { resizeItem, type Corner, type Item } from "../geometry";
import { landing } from "../pins";

const TRASH_REACH = 12;
const MAX_SWAY = 9;
const LEAN = 0.012;
const STIFFNESS = 140;
const DAMPING = 9;
const REST = 0.02;

export type ItemDrag =
  { kind: "move"; origins: Item[]; pick?: string } | { kind: "resize"; origin: Item; corner: Corner };

type ClientPoint = { clientX: number; clientY: number };

interface Options {
  surface: RefObject<HTMLDivElement | null>;
  scale: number;
  refs: Record<string, Reference>;
  linked: Set<string>;
  onMove(items: Item[]): void;
  onRemove(ids: string[]): void;
}

export function useItemDrag({ surface, scale, refs, linked, onMove, onRemove }: Options) {
  const [sway] = useState(createSway);
  const [live, setLive] = useState<Map<string, Item> | null>(null);
  const latest = useRef(live);
  const [grip, setGrip] = useState<ItemDrag["kind"] | null>(null);
  const [trashing, setTrashing] = useState<TrashState>("off");
  const trash = useRef<HTMLDivElement>(null);

  useEffect(() => () => sway.stop(), [sway]);

  const show = (items: Map<string, Item> | null) => {
    latest.current = items;
    setLive(items);
  };

  const overTrash = ({ clientX, clientY }: ClientPoint) => {
    const box = trash.current?.getBoundingClientRect();
    return (
      !!box &&
      clientX >= box.left - TRASH_REACH &&
      clientX <= box.right + TRASH_REACH &&
      clientY >= box.top - TRASH_REACH &&
      clientY <= box.bottom + TRASH_REACH
    );
  };

  const overResults = ({ clientX, clientY }: ClientPoint) =>
    document.elementFromPoint(clientX, clientY)?.closest("#search-results");

  const lift = (origins: Item[], pick: string | undefined, { clientX, clientY }: ClientPoint) => {
    const elements = origins
      .filter((item) => !linked.has(item.id))
      .flatMap((item) => surface.current?.querySelector<HTMLElement>(`[data-pin="${CSS.escape(item.id)}"]`) ?? []);
    if (!elements.length) return;
    sway.grab(elements, clientX, (element) => {
      if (element.dataset.pin !== pick) return "50% 0%";
      const box = element.getBoundingClientRect();
      return `${(clientX - box.left) / scale}px ${(clientY - box.top) / scale}px`;
    });
  };

  const update = (
    drag: ItemDrag,
    event: ClientPoint & { shiftKey: boolean; altKey: boolean },
    dx: number,
    dy: number,
    started: boolean,
  ) => {
    setGrip(drag.kind);
    const delta = { x: dx / scale, y: dy / scale };
    if (drag.kind === "resize") {
      const item = resizeItem(drag.origin, drag.corner, delta, event, refs[drag.origin.id]);
      return show(new Map([[item.id, item]]));
    }

    if (started) lift(drag.origins, drag.pick, event);
    sway.follow(event.clientX);
    const overTarget = overTrash(event);
    setTrashing(overTarget ? "over" : "armed");
    show(
      !overTarget && overResults(event)
        ? null
        : new Map(
            drag.origins.map((item) => [
              item.id,
              { ...item, x: Math.round(item.x + delta.x), y: Math.round(item.y + delta.y) },
            ]),
          ),
    );
  };

  const finish = (
    drag: ItemDrag,
    event: ClientPoint & { type: string; shiftKey: boolean; altKey: boolean },
    dx: number,
    dy: number,
  ) => {
    const changed = latest.current;
    sway.release();
    show(null);
    setGrip(null);
    setTrashing("off");

    if (event.type !== "pointerup") return;
    if (drag.kind === "resize") {
      onMove([resizeItem(drag.origin, drag.corner, { x: dx / scale, y: dy / scale }, event, refs[drag.origin.id])]);
      return;
    }
    if (overTrash(event)) return onRemove(drag.origins.map((item) => item.id));
    if (overResults(event)) return;
    if (changed)
      onMove(
        [...changed.values()].map((item) => {
          if (item.kind === "pin") return { ...item, angle: 0 };
          if (item.kind === "note" && !linked.has(item.id)) return { ...item, angle: landing() };
          return item;
        }),
      );
  };

  return { live, grip, trashing, trash, update, finish };
}

function createSway() {
  let elements: HTMLElement[] = [];
  let angle = 0;
  let spin = 0;
  let velocity = 0;
  let lastX = 0;
  let movedAt = 0;
  let lastFrame = 0;
  let frame = 0;
  let held = false;

  const apply = () => elements.forEach((element) => (element.style.transform = angle ? `rotate(${angle}deg)` : ""));

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    angle = 0;
    apply();
    elements = [];
  };

  const step = (now: number) => {
    const dt = Math.min(0.032, (now - lastFrame) / 1000) || 1 / 60;
    lastFrame = now;

    velocity = held ? velocity * 0.85 ** (dt * 60) : 0;
    const target = Math.max(-MAX_SWAY, Math.min(MAX_SWAY, velocity * LEAN));
    spin += ((target - angle) * STIFFNESS - spin * DAMPING) * dt;
    angle += spin * dt;

    if (!held && Math.abs(angle) < REST && Math.abs(spin) < REST) return stop();
    apply();
    frame = requestAnimationFrame(step);
  };

  return {
    grab(next: HTMLElement[], x: number, origin: (element: HTMLElement) => string) {
      if (reduceMotion()) return;
      angle = 0;
      spin = 0;
      apply();

      elements = next;
      elements.forEach((element) => (element.style.transformOrigin = origin(element)));
      held = true;
      lastX = x;
      movedAt = lastFrame = performance.now();
      velocity = 0;
      if (!frame) frame = requestAnimationFrame(step);
    },
    follow(x: number) {
      if (!held) return;
      const now = performance.now();
      const dt = Math.max(8, now - movedAt) / 1000;
      velocity += ((x - lastX) / dt - velocity) * 0.5;
      lastX = x;
      movedAt = now;
    },
    release() {
      held = false;
    },
    stop,
  };
}
