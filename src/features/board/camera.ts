import type { Box, Point, Viewport } from "../../types";

const MIN_SCALE = 0.2;
export const MAX_SCALE = 2;

const FIT_PADDING = { side: 72, bottom: 136 };
const DOTS = { world: 20, min: 10 };
const CELL = 128;
const MARGIN = 2;

interface Size {
  width: number;
  height: number;
  left?: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const zoomPercent = (scale: number) => Math.round(100 * clamp(scale, MIN_SCALE, MAX_SCALE));

export const pixelDensity = (scale: number) => 2 ** (Math.ceil(Math.log2(scale * window.devicePixelRatio) * 2) / 2);

export function wheelFactor({ deltaMode, deltaY, ctrlKey }: Pick<WheelEvent, "deltaMode" | "deltaY" | "ctrlKey">) {
  const unit = deltaMode === 1 ? 0.05 : deltaMode === 2 ? 1 : 0.002;
  return 2 ** (-deltaY * unit * (ctrlKey ? 10 : 1));
}

export function zoomAt(viewport: Viewport, point: Point, targetScale: number): Viewport {
  const scale = clamp(targetScale, MIN_SCALE, MAX_SCALE);
  if (scale === viewport.scale) return viewport;
  const k = scale / viewport.scale;
  return { scale, x: point.x - (point.x - viewport.x) * k, y: point.y - (point.y - viewport.y) * k };
}

export function fitBounds(bounds: Box, size: Size, max: number): Viewport {
  const width = size.width - FIT_PADDING.side * 2;
  const height = size.height - FIT_PADDING.side - FIT_PADDING.bottom;
  const scale = clamp(Math.min(width / bounds.w, height / bounds.h), MIN_SCALE, max);
  return {
    scale,
    x: (size.left ?? 0) + FIT_PADDING.side + (width - bounds.w * scale) / 2 - bounds.x * scale,
    y: FIT_PADDING.side + (height - bounds.h * scale) / 2 - bounds.y * scale,
  };
}

export function visibleArea(element: HTMLElement): Required<Size> {
  const style = getComputedStyle(element);
  const left = parseFloat(style.getPropertyValue("--left")) || 0;
  const results = element.parentElement?.querySelector("#search-results");
  const right = results ? results.getBoundingClientRect().width + 16 : 0;
  return { left, width: Math.max(0, element.clientWidth - left - right), height: element.clientHeight };
}

export function zoomBetween(a: Viewport, b: Viewport, k: number): Viewport {
  const logRatio = Math.log(b.scale / a.scale);
  const t = logRatio === 0 ? k : Math.expm1(logRatio * k) / Math.expm1(logRatio);
  return { scale: a.scale * Math.exp(logRatio * k), x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export const rasterScale = (scale: number, settled: number) =>
  scale > 1 || (scale > 0.5 && settled > 0.5) ? MAX_SCALE : 1;

export function nearby({ x, y, scale }: Viewport): Box {
  const from = (offset: number) => ((Math.floor(-offset / CELL) - MARGIN) * CELL) / scale;
  const to = (offset: number, size: number) => ((Math.ceil((size - offset) / CELL) + MARGIN) * CELL) / scale;
  const [left, top] = [from(x), from(y)];
  return { x: left, y: top, w: to(x, window.innerWidth) - left, h: to(y, window.innerHeight) - top };
}

export function dotGrid({ scale }: Viewport) {
  const step = DOTS.world * 2 ** Math.ceil(Math.log2(DOTS.min / (DOTS.world * scale))) * scale;
  const t = (step - DOTS.min) / DOTS.min;
  return { step, fade: t * t * (3 - 2 * t) };
}
