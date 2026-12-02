import type { Box, Point, Viewport } from "../../types";

const MIN_SCALE = 0.3;
export const MAX_SCALE = 2;

const FIT_PADDING = { side: 72, bottom: 136 };
const DOTS = { world: 24, min: 18 };

interface Size {
  width: number;
  height: number;
  left?: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const zoomPercent = (scale: number) =>
  Math.round((100 * (clamp(scale, MIN_SCALE, MAX_SCALE) - MIN_SCALE)) / (MAX_SCALE - MIN_SCALE));

export const pixelDensity = (scale: number) => 2 ** (Math.ceil(Math.log2(scale * window.devicePixelRatio) * 2) / 2);

export function zoomAt(viewport: Viewport, point: Point, factor: number): Viewport {
  const scale = clamp(viewport.scale * factor, MIN_SCALE, MAX_SCALE);
  if (scale === viewport.scale) return viewport;
  const k = scale / viewport.scale;
  return { scale, x: point.x - (point.x - viewport.x) * k, y: point.y - (point.y - viewport.y) * k };
}

export function fitBounds(bounds: Box, size: Size, max = 1): Viewport {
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
  const ratio = b.scale / a.scale;
  if (Math.abs(ratio - 1) < 1e-6)
    return { scale: a.scale + (b.scale - a.scale) * k, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  const [fx, fy] = [(b.x - a.x * ratio) / (1 - ratio), (b.y - a.y * ratio) / (1 - ratio)];
  const s = ratio ** k;
  return { scale: a.scale * s, x: fx - (fx - a.x) * s, y: fy - (fy - a.y) * s };
}

export function dotGrid(view: Viewport) {
  const step = DOTS.world * 2 ** Math.ceil(Math.log2(DOTS.min / (DOTS.world * view.scale))) * view.scale;
  const tile = 2 * step;
  const wrap = (value: number) => ((value % tile) + tile) % tile;
  const t = (step - DOTS.min) / DOTS.min;
  return {
    step,
    x: wrap(view.x - step),
    y: wrap(view.y - step),
    fade: t * t * (3 - 2 * t),
  };
}
