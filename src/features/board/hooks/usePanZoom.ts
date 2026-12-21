import { type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Point, Viewport } from "../../../types";
import { wheelFactor, zoomAt, zoomBetween } from "../camera";
import { reduceMotion } from "../../../lib/platform";

const FIT_MS = 380;
const WHEEL_MS = 150;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const FLING = { min: 0.35, max: 2.4, stop: 0.02, ms: 240 };
const FLING_WINDOW_MS = 80;

const scrollsInside = ({ target, ctrlKey }: WheelEvent) => {
  const box = target instanceof Element ? target.closest<HTMLElement>("[data-scroll]") : null;
  return !ctrlKey && !!box && box.scrollHeight > box.clientHeight + 1;
};

export function usePanZoom(
  surface: RefObject<HTMLElement | null>,
  saved: Viewport,
  onCommit: (view: Viewport) => void,
) {
  const [display, setDisplay] = useState<Viewport | null>(null);
  const view = display ?? saved;
  const current = useRef(view);
  const show = (next: Viewport | null) => {
    if (next) current.current = next;
    setDisplay(next);
  };
  const inertia = useRef(0);
  const flight = useRef<{
    from: Viewport;
    to: Viewport;
    start: number;
    last: number;
    ms: number;
    ease: (t: number) => number;
  } | null>(null);
  const committed = useRef(saved);
  const grabbed = useRef<{ origin: Viewport; view: Viewport; trail: { t: number; x: number; y: number }[] } | null>(
    null,
  );

  const commit = (next: Viewport) => {
    committed.current = next;
    current.current = next;
    onCommit(next);
    show(null);
  };
  const halt = () => {
    cancelAnimationFrame(inertia.current);
    inertia.current = 0;
    flight.current = null;
  };
  const settle = () => {
    if (!inertia.current) return;
    halt();
    commit(current.current);
  };
  const fly = (to: Viewport, ms: number, ease: (t: number) => number) => {
    // Retarget from the last frame, even when several wheel events arrive before the next paint.
    const start = flight.current?.last ?? performance.now();
    flight.current = { from: current.current, to, start, last: start, ms: reduceMotion() ? 0 : ms, ease };
    if (inertia.current) return;
    const step = (frame: number) => {
      const trip = flight.current;
      if (!trip) return;
      trip.last = Math.max(trip.start, frame);
      const k = trip.ms ? Math.min(1, (trip.last - trip.start) / trip.ms) : 1;
      const next = k < 1 ? zoomBetween(trip.from, trip.to, trip.ease(k)) : trip.to;
      if (k >= 1) {
        inertia.current = 0;
        flight.current = null;
        return commit(next);
      }
      show(next);
      inertia.current = requestAnimationFrame(step);
    };
    inertia.current = requestAnimationFrame(step);
  };
  const adopt = useEffectEvent((next: Viewport) => {
    if (next === committed.current) return;
    committed.current = next;
    current.current = next;
    halt();
    show(null);
  });
  useEffect(() => adopt(saved), [saved]);

  const zoom = (point: Point, factor?: number) => {
    const from = current.current;
    const pending = flight.current?.to.scale ?? from.scale;
    // Keep the new cursor position fixed in the visible frame, even mid-flight.
    const to = zoomAt(from, point, factor === undefined ? 1 : pending * factor);
    if (to === from) return settle();
    if (flight.current && to.scale === pending) return;
    if (inertia.current && !flight.current) halt();
    fly(to, WHEEL_MS, easeOut);
  };

  const wheelAt = useEffectEvent((event: WheelEvent, element: HTMLElement) => {
    if (scrollsInside(event) || (event.target instanceof Element && event.target.closest("[data-search]"))) return;
    event.preventDefault();
    const rect = element.getBoundingClientRect();
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    if (event.deltaY) zoom(point, wheelFactor(event));
  });
  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => wheelAt(event, element);
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [surface]);
  useEffect(() => () => cancelAnimationFrame(inertia.current), []);

  const grab = () => {
    settle();
    grabbed.current = { origin: current.current, view: current.current, trail: [] };
  };
  const drag = (event: { clientX: number; clientY: number }, dx: number, dy: number) => {
    const pan = grabbed.current;
    if (!pan) return;
    const now = performance.now();
    pan.view = { ...pan.origin, x: pan.origin.x + dx, y: pan.origin.y + dy };
    pan.trail = [
      ...pan.trail.filter((point) => now - point.t < FLING_WINDOW_MS),
      { t: now, x: event.clientX, y: event.clientY },
    ];
    show(pan.view);
  };
  const release = () => {
    const pan = grabbed.current;
    grabbed.current = null;
    if (!pan?.trail.length) return;
    const now = performance.now();
    const trail = pan.trail.filter((point) => now - point.t < FLING_WINDOW_MS);
    const [first, last] = [trail[0], trail.at(-1)];
    const span = first && last ? last.t - first.t : 0;
    let [vx, vy] = first && last && span > 0 ? [(last.x - first.x) / span, (last.y - first.y) / span] : [0, 0];
    const speed = Math.hypot(vx, vy);
    if (speed < FLING.min || reduceMotion()) return commit(pan.view);
    if (speed > FLING.max) [vx, vy] = [(vx * FLING.max) / speed, (vy * FLING.max) / speed];
    let next = pan.view;
    let time = now;
    current.current = next;
    const step = (frame: number) => {
      const dt = Math.max(0, Math.min(48, frame - time));
      time = frame;
      next = { ...next, x: next.x + vx * dt, y: next.y + vy * dt };
      const decay = Math.exp(-dt / FLING.ms);
      vx *= decay;
      vy *= decay;
      if (Math.hypot(vx, vy) < FLING.stop) {
        inertia.current = 0;
        return commit(next);
      }
      show(next);
      inertia.current = requestAnimationFrame(step);
    };
    inertia.current = requestAnimationFrame(step);
  };

  const flyTo = (to: Viewport) => {
    if (to === current.current) return;
    halt();
    fly(to, FIT_MS, easeInOut);
  };

  return { view, settle, grab, drag, release, flyTo, zoom };
}
