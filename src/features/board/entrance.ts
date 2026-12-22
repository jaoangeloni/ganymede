import { animate, copyOf, easing } from "../../lib/motion";
import type { BoardLink, Point } from "../../types";
import type { Item } from "./geometry";

const STAGGER_MS = 34;
const NUDGE_PX = 7;

export type Origin = "drawn" | Point | HTMLElement;

const centerOf = ({ x, y, w, h }: Item): Point => ({ x: x + w / 2, y: y + h / 2 });
const nodeOf = (canvas: Element, kind: "pin" | "link", id: string) =>
  canvas.querySelector<HTMLElement>(`[data-${kind}="${CSS.escape(id)}"]`);

export function enterItems(canvas: Element, items: Item[], origin?: Origin) {
  if (origin === "drawn") return;
  if (origin instanceof HTMLElement) {
    const pin = nodeOf(canvas, "pin", items[0].id);
    return pin && void fly(origin, pin);
  }
  const scattered = origin && items.length > 1;
  items.forEach((item, i) => {
    const pin = nodeOf(canvas, "pin", item.id);
    if (!pin) return;
    const at = centerOf(item);
    const start = scattered
      ? `translate(${origin.x - at.x}px, ${origin.y - at.y}px) scale(0.3) rotate(${((i % 3) - 1) * 10}deg)`
      : "scale(0.35)";
    animate(
      pin,
      [
        { opacity: 0, transform: start },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, transform: "none" },
      ],
      640,
      scattered ? "soft" : "jelly",
      { delay: Math.min(i, 12) * STAGGER_MS },
    );
  });
}

export function lift(card: HTMLElement) {
  const { left, top, width } = card.getBoundingClientRect();
  const copy = copyOf(card, document.body);
  copy.popover = "manual";
  Object.assign(copy.style, { inset: "auto", left: `${left}px`, top: `${top}px`, width: `${width}px`, margin: "0" });
  copy.showPopover();
  return copy;
}

async function fly(copy: HTMLElement, pin: HTMLElement) {
  const [from, to] = [copy.getBoundingClientRect(), pin.getBoundingClientRect()];
  const x = to.x + to.width / 2 - from.x - from.width / 2;
  const y = to.y + to.height / 2 - from.y - from.height / 2;
  const held: KeyframeAnimationOptions = { fill: "both", composite: "add" };
  pin.style.visibility = "hidden";
  animate(copy, [{ translate: "0 0" }, { translate: `${x}px 0` }], 460, "glide", held);
  await animate(
    copy,
    [
      { translate: "0 0", scale: 1, easing: "ease-out" },
      { translate: `0 ${Math.min(y, 0) - 46}px`, offset: 0.45, easing: "ease-in" },
      { translate: `0 ${y}px`, scale: (1.05 * to.width) / from.width },
    ],
    460,
    "linear",
    held,
  )?.finished;
  copy.remove();
  pin.style.visibility = "";
  animate(pin, [{ scale: 1.05 }, { scale: 1 }], 640, "jelly");
}

export function enterLink(canvas: Element, link: BoardLink, from: Item, to: Item, scale: number) {
  const node = nodeOf(canvas, "link", link.id);
  if (!node) return;
  for (const line of node.querySelectorAll("[data-shaft]")) {
    line.setAttribute("pathLength", "1");
    animate(line, [{ strokeDasharray: "0 1" }, { strokeDasharray: "1 1" }], 340, "glide");
  }
  const arrow = node.querySelector("[data-arrow]");
  if (arrow) animate(arrow, [{ transform: "scale(0)" }, { transform: "none" }], 560, "jelly", { delay: 270 });

  const [a, b] = [centerOf(from), centerOf(to)];
  const push = NUDGE_PX / scale / (Math.hypot(b.x - a.x, b.y - a.y) || 1);
  const target = nodeOf(canvas, "pin", to.id);
  if (target)
    animate(
      target,
      [
        { transform: "none" },
        {
          transform: `translate(${(b.x - a.x) * push}px, ${(b.y - a.y) * push}px)`,
          offset: 0.18,
          easing: easing("soft"),
        },
        { transform: "none" },
      ],
      620,
      "linear",
      { delay: 290 },
    );
}
