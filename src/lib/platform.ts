import { flushSync } from "react-dom";

export const MOD = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";

export const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const closest = <E extends Element = HTMLElement>(target: EventTarget | null, selector: string) =>
  target instanceof Element ? target.closest<E>(selector) : null;

export const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.matches("input, textarea, [contenteditable]");

export function slide(update: () => void, direction: "forward" | "back") {
  if (!document.startViewTransition || reduceMotion()) return update();
  const root = document.documentElement;
  root.dataset.slide = direction;
  const transition = document.startViewTransition(() => flushSync(update));
  transition.ready.catch(() => {});
  void transition.finished.finally(() => delete root.dataset.slide);
}
