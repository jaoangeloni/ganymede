import { useEffect, useState } from "react";
import { closest } from "../lib/platform";

const WAIT_MS = 440;
const LINGER_MS = 120;
const NEIGHBOR_PX = 96;
const HALF_WIDTH = 104;

const SIDES = {
  above: { shift: ["-50%", "-100%"], from: "0, 10px", origin: "bottom" },
  below: { shift: ["-50%", "0px"], from: "0, -10px", origin: "top" },
  right: { shift: ["0px", "-50%"], from: "-10px, 0", origin: "left" },
};

interface Tip {
  text: string;
  x: number;
  y: number;
  side: keyof typeof SIDES;
}

function tipFor(target: HTMLElement): Tip | null {
  const text = target.dataset.tooltip;
  if (!text || !target.isConnected) return null;
  const box = target.getBoundingClientRect();
  if (target.closest("[aria-orientation=vertical]"))
    return { text, x: box.right + 8, y: box.top + box.height / 2, side: "right" };
  const above = box.bottom > innerHeight - 50;
  return {
    text,
    x: Math.max(HALF_WIDTH, Math.min(innerWidth - HALF_WIDTH, box.left + box.width / 2)),
    y: above ? box.top - 8 : box.bottom + 8,
    side: above ? "above" : "below",
  };
}

export function Tooltip() {
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    let target: HTMLElement | undefined;
    let shown: Tip | null = null;
    let timeout: number | undefined;
    const place = (next: Tip | null) => {
      shown = next;
      setTip(next);
    };
    const hide = () => {
      window.clearTimeout(timeout);
      target = undefined;
      place(null);
    };
    const show = (event: Event) => {
      const next = closest(event.target, "[data-tooltip]");
      if (!next || next === target || (event.type === "focusin" && !next.matches(":focus-visible"))) return;
      window.clearTimeout(timeout);
      target = next;
      const beside = tipFor(next);
      if (shown && beside?.side === shown.side && Math.hypot(beside.x - shown.x, beside.y - shown.y) < NEIGHBOR_PX)
        return place(beside);
      place(null);
      timeout = window.setTimeout(() => place(tipFor(next)), event.type === "focusin" ? 0 : WAIT_MS);
    };
    const leave = (event: PointerEvent | FocusEvent) => {
      if (event.relatedTarget instanceof Node && target?.contains(event.relatedTarget)) return;
      window.clearTimeout(timeout);
      target = undefined;
      timeout = window.setTimeout(hide, LINGER_MS);
    };

    document.addEventListener("pointerover", show);
    document.addEventListener("focusin", show);
    document.addEventListener("pointerout", leave);
    document.addEventListener("focusout", leave);
    document.addEventListener("pointerdown", hide);
    document.addEventListener("scroll", hide, true);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener("pointerover", show);
      document.removeEventListener("focusin", show);
      document.removeEventListener("pointerout", leave);
      document.removeEventListener("focusout", leave);
      document.removeEventListener("pointerdown", hide);
      document.removeEventListener("scroll", hide, true);
    };
  }, []);

  if (!tip) return null;
  const { shift, from, origin } = SIDES[tip.side];
  return (
    <div
      aria-hidden
      className="floating-panel pointer-events-none fixed top-0 left-0 z-80 w-max max-w-48 animate-tip-in rounded-xl px-2.5 py-1 text-center text-xs text-fg transition-[translate] duration-340 ease-soft"
      style={{
        translate: `calc(${tip.x}px + ${shift[0]}) calc(${tip.y}px + ${shift[1]})`,
        transformOrigin: origin,
        "--tip-from": from,
      }}
    >
      {tip.text}
    </div>
  );
}
