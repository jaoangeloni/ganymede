import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import type { Viewport } from "../../../types";
import { dotGrid } from "../camera";

const DOT = 2;

function drawDots(canvas: HTMLCanvasElement, view: Viewport) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ratio = window.devicePixelRatio;
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  context.fillStyle = getComputedStyle(canvas).color;

  const { step, fade } = dotGrid(view);
  const size = Math.round(DOT * ratio);
  const lastRow = (canvas.clientHeight - view.y) / step;
  const lastColumn = (canvas.clientWidth - view.x) / step;
  for (let row = Math.floor(-view.y / step); row <= lastRow; row++) {
    const y = Math.round((view.y + row * step) * ratio);
    for (let column = Math.floor(-view.x / step); column <= lastColumn; column++) {
      context.globalAlpha = (row | column) & 1 ? fade : 1;
      context.fillRect(Math.round((view.x + column * step) * ratio), y, size, size);
    }
  }
}

export function DotGrid({ view }: { view: Viewport }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const draw = useEffectEvent(() => {
    if (canvas.current) drawDots(canvas.current, view);
  });

  useLayoutEffect(() => draw(), [view]);
  useEffect(() => {
    if (!canvas.current) return;
    const resized = new ResizeObserver(() => draw());
    const themed = new MutationObserver(() => draw());
    resized.observe(canvas.current);
    themed.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => {
      resized.disconnect();
      themed.disconnect();
    };
  }, []);

  return (
    <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full text-(--grid-dot)" />
  );
}
