import { useEffect, useId, useRef } from "react";
import { reduceMotion } from "../lib/platform";

const LAP_MS = 1100;
const ORBIT_MS = 14000;

const lap = (passing: "front" | "behind"): Keyframe[] =>
  Array.from({ length: 41 }, (_, i) => {
    const turn = (i / 40) * 2 * Math.PI;
    const along = (9.9 * (Math.cos(turn) - 1)) / Math.SQRT2;
    const across = (3.4 * Math.sin(turn)) / Math.SQRT2;
    return {
      transform: `translate(${along + across}px, ${across - along}px)`,
      visibility: Math.sin(turn) < -1e-9 === (passing === "behind") ? "visible" : "hidden",
    };
  });

const moon = (
  <>
    <circle cx="17.4" cy="6.6" r="4.6" fill="url(#mark-moon)" stroke="#b0660a" strokeWidth=".6" />
    <ellipse cx="17" cy="4.6" rx="2.9" ry="1.7" fill="url(#mark-gloss)" />
  </>
);

export function Mark({ size, orbiting = false }: { size: number; orbiting?: boolean }) {
  const mark = useRef<SVGSVGElement>(null);
  const mask = useId();

  const orbit = (timing: KeyframeAnimationOptions) => {
    if (!mark.current || reduceMotion()) return [];
    return [...mark.current.querySelectorAll<SVGElement>("[data-passing]")].map((part) =>
      part.animate(lap(part.dataset.passing === "behind" ? "behind" : "front"), timing),
    );
  };

  useEffect(() => {
    if (!orbiting) return;
    const running = orbit({ duration: ORBIT_MS, iterations: Infinity });
    return () => running.forEach((animation) => animation.cancel());
  }, [orbiting]);

  return (
    <svg
      ref={mark}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden
      className="overflow-visible"
      onPointerEnter={() => {
        if (!mark.current?.querySelector("[data-passing]")?.getAnimations().length)
          orbit({ duration: LAP_MS, easing: "ease-in-out" });
      }}
    >
      <mask id={mask}>
        <path fill="#fff" d="M-6-6h36v36H-6z" />
        <circle data-passing="front" cx="17.4" cy="6.6" r="6" />
      </mask>
      <g data-passing="behind" visibility="hidden">
        {moon}
      </g>
      <g mask={`url(#${mask})`}>
        <circle cx="10.4" cy="13.6" r="8.6" fill="url(#mark-planet)" stroke="#0b5cb8" strokeWidth=".6" />
        <circle cx="10.4" cy="13.6" r="8.1" fill="url(#mark-glow)" />
        <ellipse cx="9.6" cy="9.4" rx="5.6" ry="3.4" fill="url(#mark-gloss)" />
      </g>
      <g data-passing="front">{moon}</g>
    </svg>
  );
}
