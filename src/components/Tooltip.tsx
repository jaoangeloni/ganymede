import { useEffect, useState } from "react";
import { closest } from "../lib/platform";

export function Tooltip() {
  const [tip, setTip] = useState<{ text: string; x: number; y: number; above: boolean } | null>(null);

  useEffect(() => {
    let target: HTMLElement | undefined;
    let timeout: number | undefined;
    const hide = () => {
      window.clearTimeout(timeout);
      target = undefined;
      setTip(null);
    };
    const show = (event: Event) => {
      const next = closest(event.target, "[data-tooltip]");
      if (!next || next === target || (event.type === "focusin" && !next.matches(":focus-visible"))) return;
      hide();
      target = next;
      timeout = window.setTimeout(
        () => {
          const text = next.dataset.tooltip;
          if (!text || !next.isConnected) return;
          const box = next.getBoundingClientRect();
          const above = box.bottom > innerHeight - 50;
          setTip({ text, x: box.left + box.width / 2, y: above ? box.top - 8 : box.bottom + 8, above });
        },
        event.type === "focusin" ? 0 : 440,
      );
    };
    const leave = (event: PointerEvent | FocusEvent) => {
      if (!(event.relatedTarget instanceof Node && target?.contains(event.relatedTarget))) hide();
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
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed z-80 w-max max-w-48 -translate-x-1/2 animate-fade-in rounded-md bg-surface px-2.5 py-1.5 text-center text-xs text-fg shadow-float"
      style={{
        left: `clamp(104px, ${tip.x}px, calc(100% - 104px))`,
        top: tip.y,
        translate: tip.above ? "0 -100%" : undefined,
      }}
    >
      {tip.text}
    </div>
  );
}
