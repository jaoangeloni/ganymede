import {
  type Dispatch,
  type PointerEvent,
  type RefObject,
  type SetStateAction,
  useCallback,
  useRef,
  useState,
} from "react";
import { toggle } from "../../../lib/library";
import { closest } from "../../../lib/platform";
import type { BoardLink, Box, Point, Reference, Side } from "../../../types";
import { CONNECTION_SIDES, edgeAt, type Linking, type LinkTarget } from "../connections";
import { CORNERS, drawShape, marqueeHits, shapeAt, type Item } from "../geometry";
import { SHAPE } from "../pins";
import { useItemDrag, type ItemDrag } from "./useItemDrag";
import type { Tool } from "../components/Toolbar";
import type { usePanZoom } from "./usePanZoom";

const DRAG_THRESHOLD = 3;
const SNAP_DISTANCE = 14;

type Gesture = { pointerId: number; startX: number; startY: number; moved: boolean } & (
  | { kind: "pan" }
  | { kind: "place" }
  | { kind: "draw"; from: Point }
  | ItemDrag
  | { kind: "marquee"; base: string[] }
  | { kind: "link"; from: string; side: Side }
);

type CanvasEvent = PointerEvent<HTMLDivElement>;

interface Options {
  surface: RefObject<HTMLDivElement | null>;
  camera: ReturnType<typeof usePanZoom>;
  links: BoardLink[];
  selection: string[];
  setSelection: Dispatch<SetStateAction<string[]>>;
  items: Item[];
  stacking: Map<string, number>;
  itemOf(id: string): Item | undefined;
  refs: Record<string, Reference>;
  tool: Tool;
  spaceHeld: boolean;
  onNote(center: Point): void;
  onCast(at: Point): void;
  onShape(box: Box, drawn?: boolean): void;
  onLink(from: string, to: string, side: Side, toSide: Side): void;
  onMove(items: Item[]): void;
}

export function useBoardGestures({
  surface,
  camera,
  links,
  selection,
  setSelection,
  items,
  stacking,
  itemOf,
  refs,
  tool,
  spaceHeld,
  onNote,
  onCast,
  onShape,
  onLink,
  onMove,
}: Options) {
  const view = camera.view;
  const gesture = useRef<Gesture | null>(null);
  const selectItem = useCallback(
    (id: string, extend: boolean) => setSelection((current) => (extend ? toggle(current, id) : [id])),
    [setSelection],
  );
  const [panning, setPanning] = useState(false);
  const [holdingItem, setHoldingItem] = useState(false);
  const { update, finish, sway, ...dragFeedback } = useItemDrag({
    scale: view.scale,
    refs,
    onMove,
  });
  const [marquee, setMarquee] = useState<Box | null>(null);
  const [linking, setLinking] = useState<Linking | null>(null);
  const [aim, setAim] = useState<Point | null>(null);
  const [draft, setDraft] = useState<Box | null>(null);
  const pointer = useRef<Point | null>(null);

  const worldOf = (event: { clientX: number; clientY: number }): Point => {
    const rect = surface.current!.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left - view.x) / view.scale,
      y: (event.clientY - rect.top - view.y) / view.scale,
    };
  };

  const linkTarget = (event: CanvasEvent, from: string): LinkTarget | null => {
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (!surface.current?.contains(hit) || closest(hit, "[data-search], [role=toolbar]")) return null;
    const id = closest(hit, "[data-pin]")?.dataset.pin;
    const point = worldOf(event);
    const hovered = id ? itemOf(id) : undefined;
    let target: LinkTarget | null = null;
    let nearest = SNAP_DISTANCE / view.scale;
    for (const item of hovered ? [hovered] : items) {
      if (item.id === from) continue;
      const edge = edgeAt(item, point);
      if (
        edge &&
        (edge.distance < nearest ||
          (edge.distance === nearest && target && (stacking.get(item.id) ?? 0) > (stacking.get(target.id) ?? 0)))
      ) {
        target = { id: item.id, side: edge.side };
        nearest = edge.distance;
      }
    }
    return target;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (
      gesture.current ||
      (event.button !== 0 && event.button !== 1) ||
      closest(event.target, "button, textarea, [role=toolbar], [data-search], [data-item-tools]")
    )
      return;
    event.currentTarget.setPointerCapture(event.pointerId);
    camera.settle();
    sway.stop();
    const corner = closest(event.target, "[data-corner]")?.dataset.corner;
    const edge = closest(event.target, "[data-handle]")?.dataset.handle;
    const side = CONNECTION_SIDES.find((item) => item === edge);
    const link = closest<SVGElement>(event.target, "[data-link]")?.dataset.link;
    const id = closest(event.target, "[data-pin]")?.dataset.pin;
    const start = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false };
    if (event.button === 1 || spaceHeld) {
      gesture.current = { kind: "pan", ...start };
      camera.grab();
      setPanning(true);
    } else if (tool === "note" || tool === "wand") {
      gesture.current = { kind: "place", ...start };
      camera.grab();
    } else if (tool === "shape") {
      gesture.current = { kind: "draw", ...start, from: worldOf(event) };
    } else if (id && side) {
      gesture.current = { kind: "link", ...start, from: id, side };
    } else if (link) {
      setSelection(event.shiftKey ? toggle(selection, link) : [link]);
    } else if (!id) {
      const rect = surface.current!.getBoundingClientRect();
      gesture.current = {
        kind: "marquee",
        ...start,
        startX: event.clientX - rect.left,
        startY: event.clientY - rect.top,
        base: event.shiftKey ? selection : [],
      };
    } else if (corner) {
      const origin = itemOf(id);
      const grip = CORNERS.find((item) => item === corner);
      if (origin && grip) gesture.current = { kind: "resize", ...start, origin, corner: grip };
    } else {
      const picked = event.shiftKey ? toggle(selection, id) : selection.includes(id) ? selection : [id];
      setSelection(picked);
      if (picked.includes(id)) {
        gesture.current = {
          kind: "move",
          ...start,
          origins: picked.flatMap((other) => itemOf(other) ?? []),
          pick: event.shiftKey ? undefined : id,
        };
        setHoldingItem(true);
      }
    }
  };

  const onPointerMove = (event: CanvasEvent) => {
    pointer.current = { x: event.clientX, y: event.clientY };
    if (tool === "note") setAim(closest(event.target, "[role=toolbar]") ? null : worldOf(event));
    const drag = gesture.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.kind === "marquee") {
      const rect = surface.current!.getBoundingClientRect();
      const [x, y] = [event.clientX - rect.left, event.clientY - rect.top];
      if (!drag.moved && Math.hypot(x - drag.startX, y - drag.startY) < DRAG_THRESHOLD) return;
      drag.moved = true;
      const box = {
        x: Math.min(drag.startX, x),
        y: Math.min(drag.startY, y),
        w: Math.abs(x - drag.startX),
        h: Math.abs(y - drag.startY),
      };
      setMarquee(box);
      const hits = marqueeHits(items, box, view);
      const picked = [...new Set([...drag.base, ...hits])];
      return setSelection((current) => (current.join() === picked.join() ? current : picked));
    }
    const [dx, dy] = [event.clientX - drag.startX, event.clientY - drag.startY];
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;

    if (!drag.moved && drag.kind === "move" && drag.origins.length === 1) {
      const start = worldOf({ clientX: drag.startX, clientY: drag.startY });
      sway.grab(event.currentTarget, drag.origins[0], links, start, view.scale);
    }
    drag.moved = true;
    if (drag.kind === "pan" || drag.kind === "place") return camera.drag(event, dx, dy);
    if (drag.kind === "draw") return setDraft(drawShape(drag.from, worldOf(event), event));
    if (drag.kind === "link")
      return setLinking({ from: drag.from, side: drag.side, to: linkTarget(event, drag.from), at: worldOf(event) });
    update(drag, event, dx, dy);
  };

  const reset = () => {
    gesture.current = null;
    setPanning(false);
    setHoldingItem(false);
    setMarquee(null);
    setLinking(null);
    setDraft(null);
  };

  const onPointerUp = (event: CanvasEvent) => {
    const drag = gesture.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    reset();
    if (drag.kind === "place") {
      if (!drag.moved && event.type === "pointerup") (tool === "wand" ? onCast : onNote)(worldOf(event));
      return camera.release();
    }
    if (drag.kind === "draw") {
      if (event.type !== "pointerup") return;
      if (!drag.moved) return onShape(shapeAt(drag.from));
      const box = drawShape(drag.from, worldOf(event), event);
      if (Math.min(box.w, box.h) >= SHAPE.min) onShape(box, true);
      return;
    }
    if (drag.kind === "link") {
      const to = event.type === "pointerup" ? linkTarget(event, drag.from) : null;
      if (to && drag.moved) onLink(drag.from, to.id, drag.side, to.side);
      return;
    }
    if (drag.kind === "marquee") return !drag.moved && !event.shiftKey && setSelection([]);
    if (drag.kind === "pan") {
      if (!drag.moved && !event.shiftKey) setSelection([]);
      return camera.release();
    }
    if (!drag.moved) {
      if (drag.kind === "move" && drag.pick) setSelection([drag.pick]);
      return;
    }
    finish(drag, event, event.clientX - drag.startX, event.clientY - drag.startY);
  };

  return {
    selectItem,
    ...dragFeedback,
    panning,
    holdingItem,
    marquee,
    linking,
    aim,
    draft,
    pointer,
    worldOf,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onLostPointerCapture: onPointerUp,
      onPointerLeave: () => {
        pointer.current = null;
        setAim(null);
      },
    },
  };
}
