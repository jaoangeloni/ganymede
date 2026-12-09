import { type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Viewport } from "../../../types";
import { zoomAt, zoomBetween } from "../camera";
import { reduceMotion } from "../../../lib/platform";

const WHEEL = { k: 0.0025, pinch: 0.01, ms: 380, fine: 150 };
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const FLING = { min: 0.35, max: 2.4, stop: 0.02, ms: 240 };
const FLING_WINDOW_MS = 80;

const scrollsInside = ({ target, deltaY }: WheelEvent) => {
  const box = target instanceof Element ? target.closest<HTMLElement>("[data-scroll]") : null;
  if (!box || box.scrollHeight <= box.clientHeight + 1) return false;
  return deltaY < 0 ? box.scrollTop > 0 : box.scrollTop + box.clientHeight < box.scrollHeight - 1;
};

export function usePanZoom(
  surface: RefObject<HTMLElement | null>,
  saved: Viewport,
  onCommit: (view: Viewport) => void,
) {
  const [display, setDisplay] = useState<Viewport | null>(null);
  const view = display ?? saved;
  const current = useRef(view);
  current.current = view;
  const show = (next: Viewport | null) => {
    if (next) current.current = next;
    setDisplay(next);
  };
  const inertia = useRef(0);
  const flight = useRef<{
    from: Viewport;
    to: Viewport;
    start: number;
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
    const now = performance.now();
    flight.current = { from: current.current, to, start: now, ms: reduceMotion() ? 0 : ms, ease };
    if (inertia.current) return;
    const step = (frame: number) => {
      const trip = flight.current;
      if (!trip) return;
      const k = trip.ms ? Math.min(1, (frame - trip.start) / trip.ms) : 1;
      const next = k < 1 ? zoomBetween(trip.from, trip.to, trip.ease(k)) : trip.to;
      current.current = next;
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
    halt();
    show(null);
  });
  useEffect(() => adopt(saved), [saved]);

  const wheelAt = useEffectEvent((event: WheelEvent, element: HTMLElement) => {
    if (scrollsInside(event) || (event.target instanceof Element && event.target.closest("[data-search]"))) return;
    event.preventDefault();
    const rect = element.getBoundingClientRect();
    const delta = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 16 : event.deltaY;
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    const going = flight.current;
    const from = going?.to ?? current.current;
    const to = zoomAt(from, point, Math.exp(-delta * (event.ctrlKey ? WHEEL.pinch : WHEEL.k)));
    if (to === from) return;
    if (inertia.current && !going) halt();
    const fine = event.ctrlKey || Math.abs(delta) < 40;
    fly(to, fine ? WHEEL.fine : WHEEL.ms, going ? easeOut : easeInOut);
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
      const dt = Math.min(48, frame - time);
      time = frame;
      next = { ...next, x: next.x + vx * dt, y: next.y + vy * dt };
      const decay = Math.exp(-dt / FLING.ms);
      vx *= decay;
      vy *= decay;
      current.current = next;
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
    fly(to, WHEEL.ms, easeInOut);
  };

  return { view, settle, grab, drag, release, flyTo };
}
