import { reduceMotion } from "./platform";

type Ease = "swift" | "soft" | "jelly" | "glide";

export const easing = (name: Ease) =>
  getComputedStyle(document.documentElement).getPropertyValue(`--ease-${name}`).trim();

export function animate(
  element: Element,
  frames: Keyframe[],
  duration: number,
  ease: Ease | "linear",
  options?: KeyframeAnimationOptions,
) {
  if (reduceMotion()) return;
  return element.animate(frames, {
    duration,
    easing: ease === "linear" ? ease : easing(ease),
    fill: "backwards",
    ...options,
  });
}

export async function leave(...elements: Element[]) {
  for (const element of elements) for (const running of element.getAnimations()) running.cancel();
  for (const element of elements) element.setAttribute("data-leaving", "");
  await Promise.allSettled(elements.flatMap((element) => element.getAnimations().map(({ finished }) => finished)));
}

export function copyOf(element: HTMLElement, parent: Element) {
  const copy = element.cloneNode(true) as HTMLElement;
  copy.inert = true;
  parent.append(copy);
  if (copy.popover) copy.showPopover();
  for (const entrance of copy.getAnimations({ subtree: true }))
    if (entrance.effect?.getComputedTiming().iterations !== Infinity) entrance.finish();
  return copy;
}

export function ghost(element: HTMLElement | null) {
  if (!element) return;
  return () => {
    const parent = element.parentElement;
    const top = element.offsetTop;
    queueMicrotask(() => {
      if (element.isConnected || !parent?.isConnected || reduceMotion()) return;
      const copy = copyOf(element, parent);
      copy.style.top = `${top}px`;
      void leave(copy).then(() => copy.remove());
    });
  };
}
