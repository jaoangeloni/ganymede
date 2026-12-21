import { reduceMotion } from "../../lib/platform";
import type { BoardLink, Point } from "../../types";
import type { Item } from "./geometry";

const MAX_SWAY = 9;
const LEAN = 0.012;
const STIFFNESS = 140;
const DAMPING = 9;
const REST = 0.02;

// Rotate the existing item layers without changing board geometry or triggering React renders.
export function createSway() {
  let elements: HTMLElement[] = [];
  let angle = 0;
  let spin = 0;
  let velocity = 0;
  let lastX = 0;
  let movedAt = 0;
  let lastFrame = 0;
  let frame = 0;
  let scale = 1;
  let held = false;

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    angle = spin = velocity = lastX = 0;
    for (const el of elements) {
      el.style.rotate = "";
      el.style.transformOrigin = "";
    }
    elements = [];
  };

  const step = (now: number) => {
    const dt = Math.max(0, Math.min(0.032, (now - lastFrame) / 1000));
    lastFrame = now;
    velocity *= 0.85 ** (dt * 60);
    const target = Math.max(-MAX_SWAY, Math.min(MAX_SWAY, velocity * LEAN));
    spin += ((target - angle) * STIFFNESS - spin * DAMPING) * dt;
    angle += spin * dt;
    if (Math.abs(target) < REST && Math.abs(angle) < REST && Math.abs(spin) < REST) {
      if (!held) return stop();
      frame = 0;
      angle = spin = velocity = 0;
      for (const el of elements) el.style.rotate = "";
      return;
    }
    for (const el of elements) el.style.rotate = `${angle / scale}deg`;
    frame = requestAnimationFrame(step);
  };

  return {
    grab(
      surface: HTMLElement,
      items: Item[],
      links: BoardLink[],
      start: Point,
      pick: string | undefined,
      zoom: number,
    ) {
      if (reduceMotion()) return;
      const linked = new Set(links.flatMap(({ from, to }) => [from, to]));
      for (const item of items) {
        if (linked.has(item.id)) continue;
        const el = surface.querySelector<HTMLElement>(`[data-pin="${CSS.escape(item.id)}"]`);
        if (!el) continue;
        el.style.transformOrigin = item.id === pick ? `${start.x - item.x}px ${start.y - item.y}px` : "50% 0%";
        elements.push(el);
      }
      scale = Math.max(1, zoom);
      held = true;
      movedAt = performance.now();
    },
    follow(dx: number) {
      if (!elements.length) return;
      const now = performance.now();
      const dt = Math.max(8, now - movedAt) / 1000;
      velocity += ((dx - lastX) / dt - velocity) * 0.5;
      lastX = dx;
      movedAt = now;
      if (!frame && velocity) {
        lastFrame = now;
        frame = requestAnimationFrame(step);
      }
    },
    release() {
      held = false;
      velocity = 0;
      if (!frame) stop();
    },
    stop,
  };
}
