import { animate, copyOf, easing } from "../../lib/motion";
import type { BoardLink, Point } from "../../types";
import type { Item } from "./geometry";

const STAGGER_MS = 34;
const RECOIL = { reach: 620, most: 24, push: 46, lag: 0.18 };

export type Origin = "drawn" | Point | HTMLElement | { burst: Point };

export const isBurst = (origin?: Origin): origin is { burst: Point } => typeof origin === "object" && "burst" in origin;
const centerOf = ({ x, y, w, h }: Item): Point => ({ x: x + w / 2, y: y + h / 2 });
const nodeOf = (canvas: Element, kind: "pin" | "link", id: string) =>
  canvas.querySelector<HTMLElement>(`[data-${kind}="${CSS.escape(id)}"]`);

export function enterItems(canvas: Element, items: Item[], origin?: Origin) {
  if (origin === "drawn") return;
  if (origin instanceof HTMLElement) {
    const pin = nodeOf(canvas, "pin", items[0].id);
    return pin && void fly(origin, pin);
  }
  if (isBurst(origin)) return burst(canvas, items, origin.burst);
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

function burst(canvas: Element, items: Item[], from: Point) {
  items.forEach((item, i) => {
    const pin = nodeOf(canvas, "pin", item.id);
    if (!pin?.firstElementChild) return;
    const at = centerOf(item);
    const [x, y] = [from.x - at.x, from.y - at.y];
    const duration = 820 + Math.min(300, Math.hypot(x, y) * 0.4);
    const spin = Math.sign(x || 1) * (70 + (i % 3) * 35);
    const flight = [
      { transform: `translate(${x}px, ${y}px)`, easing: "ease-out" },
      { transform: `translate(${x * -0.1}px, ${y * -0.1}px)`, offset: 0.55, easing: "ease-in-out" },
      { transform: "none" },
    ];
    const paper = [
      { transform: `scale(0.12) rotate(${spin}deg)`, easing: "ease-out" },
      { transform: `scale(1.22) rotate(${spin * -0.06}deg)`, offset: 0.5, easing: "ease-in" },
      { transform: "scale(0.96)", offset: 0.8, easing: "ease-out" },
      { transform: "none" },
    ];
    pin.dataset.flying = "";
    animate(pin.firstElementChild, paper, duration, "linear");
    void Promise.resolve(animate(pin, flight, duration, "linear")?.finished).finally(() => delete pin.dataset.flying);
  });
}

export function recoil(canvas: Element, items: Item[], links: BoardLink[], from: Point) {
  const jelly = easing("jelly");
  items
    .map((item) => {
      const at = centerOf(item);
      return { id: item.id, x: at.x - from.x, y: at.y - from.y, distance: Math.hypot(at.x - from.x, at.y - from.y) };
    })
    .filter(({ id, distance }) => distance < RECOIL.reach && !links.some(({ from, to }) => from === id || to === id))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, RECOIL.most)
    .map((near) => ({ ...near, pin: nodeOf(canvas, "pin", near.id) }))
    .filter(({ pin }) => !pin?.getAnimations().length)
    .forEach(({ pin, x, y, distance }) => {
      const push = (RECOIL.push * (1 - distance / RECOIL.reach)) / (distance || 1);
      const away = `translate(${x * push}px, ${y * push}px) rotate(${Math.sign(x) * push * 40}deg)`;
      const frames = [
        { transform: "none", easing: "ease-out" },
        { transform: away, offset: 0.14, easing: jelly },
        { transform: "none" },
      ];
      if (pin) animate(pin, frames, 820, "linear", { delay: distance * RECOIL.lag });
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

export function enterLink(canvas: Element, id: string) {
  const node = nodeOf(canvas, "link", id);
  if (!node) return;
  for (const line of node.querySelectorAll("[data-shaft]")) {
    line.setAttribute("pathLength", "1");
    animate(line, [{ strokeDasharray: "0 1" }, { strokeDasharray: "1 1" }], 340, "glide");
  }
  const arrow = node.querySelector("[data-arrow]");
  if (arrow) animate(arrow, [{ transform: "scale(0)" }, { transform: "none" }], 560, "jelly", { delay: 270 });
}
