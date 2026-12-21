import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { wheelFactor, zoomBetween } from "../board/camera";
import type { Point, Viewport } from "../../types";
import { galleryTiles, zoomGallery, type GalleryPrint, type GalleryTile } from "./gallery";

const MOTION = "(prefers-reduced-motion: reduce)";

function paint(element: HTMLButtonElement, { x, y, width, height, tilt, depth }: GalleryTile) {
  const { style } = element;
  style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${tilt}deg)`;
  style.width = `${width}px`;
  style.height = `${height}px`;
  style.opacity = `${0.66 + 0.34 * depth}`;
  style.zIndex = `${Math.round(depth * 100)}`;
}

export function usePrintGallery(surface: RefObject<HTMLDivElement | null>, prints: GalleryPrint[]) {
  const [tiles, setTiles] = useState<GalleryTile[]>([]);
  const [zoom, setZoom] = useState(1);
  const [moving, setMoving] = useState(false);
  const commands = useRef<{ zoomBy(factor: number): void; toggleMotion(): void }>(null);
  const positions = useRef(new Map<string, GalleryTile>());
  const elements = useRef(new Map<string, HTMLButtonElement>());

  const attach = useCallback((key: string, element: HTMLButtonElement | null) => {
    if (!element) {
      elements.current.delete(key);
      return;
    }
    elements.current.set(key, element);
    const tile = positions.current.get(key);
    if (tile) paint(element, tile);
  }, []);

  useEffect(() => {
    const stage = surface.current;
    if (!stage) return;
    const preference = matchMedia(MOTION);
    let playing = !preference.matches;
    let visible = true;
    let view: Viewport = { x: 0, y: 0, scale: 1 };
    let aim = view;
    let size = { width: stage.clientWidth, height: stage.clientHeight };
    let frame = 0;
    let previous = 0;
    let time = 0;
    let drag: { id: number; x: number; y: number; origin: Point; moved: boolean } | null = null;
    let suppressClick = false;

    function schedule() {
      if (!frame && visible) frame = requestAnimationFrame(draw);
    }

    function draw(now: number) {
      frame = 0;
      const elapsed = previous ? Math.min(now - previous, 32) : 16;
      previous = now;
      if (playing && !drag) time += elapsed / 1000;
      const close =
        Math.abs(view.x - aim.x) < 0.1 && Math.abs(view.y - aim.y) < 0.1 && Math.abs(view.scale - aim.scale) < 0.001;
      view = preference.matches || close ? aim : zoomBetween(view, aim, 1 - Math.exp(-elapsed / 85));
      const next = galleryTiles(prints, size, view, time);
      const changed = next.length !== positions.current.size || next.some(({ key }) => !positions.current.has(key));
      positions.current = new Map(next.map((tile) => [tile.key, tile]));
      for (const tile of next) {
        const element = elements.current.get(tile.key);
        if (element) paint(element, tile);
      }
      if (changed) setTiles(next);
      if ((playing && !drag) || view !== aim) schedule();
      else previous = 0;
    }

    const zoomBy = (factor: number, at = { x: stage.clientWidth / 2, y: stage.clientHeight / 2 }) => {
      const next = zoomGallery(aim, at, factor);
      if (next === aim) return false;
      aim = next;
      setZoom(next.scale);
      schedule();
      return true;
    };

    const toggleMotion = () => {
      playing = !playing;
      setMoving(playing);
      schedule();
    };
    commands.current = { zoomBy, toggleMotion };
    setMoving(playing);
    setZoom(1);
    const onPreference = () => {
      playing = !preference.matches;
      setMoving(playing);
      schedule();
    };

    const wheel = (event: WheelEvent) => {
      if (!event.deltaY) return;
      const rect = stage.getBoundingClientRect();
      const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      if (zoomBy(wheelFactor(event), point) || event.ctrlKey) event.preventDefault();
    };
    const pointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || drag) return;
      suppressClick = false;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: aim, moved: false };
    };
    const pointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 5) return;
        stage.setPointerCapture(event.pointerId);
        stage.dataset.dragging = "";
        drag.moved = true;
        suppressClick = true;
      }
      aim = { ...aim, x: drag.origin.x + dx, y: drag.origin.y + dy };
      schedule();
    };
    const release = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      drag = null;
      delete stage.dataset.dragging;
      schedule();
    };
    const pointerLeave = (event: PointerEvent) => {
      if (!drag?.moved) release(event);
    };
    const click = (event: MouseEvent) => {
      if (event.detail && suppressClick) event.stopPropagation();
    };
    const keyDown = (event: KeyboardEvent) => {
      if (event.target !== stage) return;
      switch (event.key) {
        case "ArrowLeft":
          aim = { ...aim, x: aim.x + 80 };
          break;
        case "ArrowRight":
          aim = { ...aim, x: aim.x - 80 };
          break;
        case "ArrowUp":
          aim = { ...aim, y: aim.y + 56 };
          break;
        case "ArrowDown":
          aim = { ...aim, y: aim.y - 56 };
          break;
        case "+":
        case "=":
          zoomBy(1.2);
          break;
        case "-":
          zoomBy(1 / 1.2);
          break;
        case "Enter": {
          const nearest = [...positions.current.values()].reduce<GalleryTile | undefined>((best, tile) => {
            const distance = (entry: GalleryTile) =>
              Math.hypot(entry.x - stage.clientWidth / 2, entry.y - stage.clientHeight / 2);
            return !best || distance(tile) < distance(best) ? tile : best;
          }, undefined);
          if (nearest) elements.current.get(nearest.key)?.click();
          break;
        }
        default:
          return;
      }
      event.preventDefault();
      schedule();
    };

    const resize = new ResizeObserver(() => {
      size = { width: stage.clientWidth, height: stage.clientHeight };
      schedule();
    });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
      else {
        cancelAnimationFrame(frame);
        frame = previous = 0;
      }
    });
    resize.observe(stage);
    intersection.observe(stage);
    preference.addEventListener("change", onPreference);
    stage.addEventListener("wheel", wheel, { passive: false });
    stage.addEventListener("pointerdown", pointerDown);
    stage.addEventListener("pointermove", pointerMove);
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
    stage.addEventListener("lostpointercapture", release);
    stage.addEventListener("pointerleave", pointerLeave);
    stage.addEventListener("click", click, true);
    stage.addEventListener("keydown", keyDown);
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      preference.removeEventListener("change", onPreference);
      stage.removeEventListener("wheel", wheel);
      stage.removeEventListener("pointerdown", pointerDown);
      stage.removeEventListener("pointermove", pointerMove);
      stage.removeEventListener("pointerup", release);
      stage.removeEventListener("pointercancel", release);
      stage.removeEventListener("lostpointercapture", release);
      stage.removeEventListener("pointerleave", pointerLeave);
      stage.removeEventListener("click", click, true);
      stage.removeEventListener("keydown", keyDown);
      commands.current = null;
    };
  }, [prints, surface]);

  return { tiles, attach, zoom, moving, commands };
}
