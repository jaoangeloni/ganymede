import type { Box, Point, Viewport } from "../../types";

const MIN_SCALE = 0.2;
export const MAX_SCALE = 2;

const FIT_PADDING = { side: 72, bottom: 136 };
const DOTS = { world: 24, min: 18 };

interface Size {
  width: number;
  height: number;
  left?: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const zoomPercent = (scale: number) => Math.round(100 * clamp(scale, MIN_SCALE, MAX_SCALE));

export const pixelDensity = (scale: number) => 2 ** (Math.ceil(Math.log2(scale * window.devicePixelRatio) * 2) / 2);

// https://d3js.org/d3-zoom#zoom_wheelDelta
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

export function dotGrid(view: Viewport) {
  const step = DOTS.world * 2 ** Math.ceil(Math.log2(DOTS.min / (DOTS.world * view.scale))) * view.scale;
  // Keep the tile size fixed so zoom only changes the grid transform and opacity.
  const tile = 2 * step;
  const wrap = (value: number) => ((value % tile) + tile) % tile;
  const t = (step - DOTS.min) / DOTS.min;
  return {
    transform: `translate(${wrap(view.x) - step}px, ${wrap(view.y) - step}px) scale(${step / DOTS.min})`,
    tile: `${DOTS.min * 2}px`,
    fade: t * t * (3 - 2 * t),
  };
}
