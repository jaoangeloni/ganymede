import { useLayoutEffect, useRef } from "react";
import { Icon, type IconName } from "../../../components/Icon";
import { reduceMotion } from "../../../lib/platform";

const ICONS: IconName[] = [
  "image",
  "note",
  "rectangle",
  "folder",
  "web",
  "trash",
  "eye",
  "cursor",
  "catalog",
  "pencil",
  "search",
  "copy",
];
const COUNT = 36;
const RADIUS = 132;
const ICON_SIZE = 28;
const VIEW_DISTANCE = 900;
const LEAN = Math.PI / 9;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const LAP_MS = 40000;
const STEPS = 72;
const RESTACK_MS = 250;

const places = Array.from({ length: COUNT }, (_, place) => place);

export function IconSphere() {
  const sphere = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const icons = [...sphere.current!.children] as HTMLElement[];
    const laps = icons.map((icon, place) => icon.animate(lapOf(place), { duration: LAP_MS, iterations: Infinity }));
    if (reduceMotion()) for (const lap of laps) lap.pause();
    const stack = () =>
      icons.forEach((icon, place) => {
        const { depth } = pointOf(place, Number(laps[place].currentTime) / LAP_MS);
        icon.style.zIndex = depth > 0 ? "1" : "0";
      });
    stack();
    const timer = setInterval(stack, RESTACK_MS);
    return () => {
      clearInterval(timer);
      for (const lap of laps) {
        lap.commitStyles();
        lap.cancel();
      }
    };
  }, []);

  return (
    <div ref={sphere} aria-hidden className="relative isolate grid size-72 place-items-center">
      {places.map((place) => (
        <span key={place} className="absolute will-change-transform">
          <Icon name={ICONS[place % ICONS.length]} size={ICON_SIZE} />
        </span>
      ))}
    </div>
  );
}

function pointOf(place: number, laps: number) {
  const height = 1 - (2 * place + 1) / COUNT;
  const angle = place * GOLDEN_ANGLE - laps * 2 * Math.PI;
  const ring = Math.sqrt(1 - height ** 2);
  const across = ring * Math.sin(angle);
  return {
    x: RADIUS * ring * Math.cos(angle),
    y: RADIUS * (across * Math.sin(LEAN) - height * Math.cos(LEAN)),
    depth: RADIUS * (across * Math.cos(LEAN) + height * Math.sin(LEAN)),
  };
}

function lapOf(place: number): Keyframe[] {
  return Array.from({ length: STEPS + 1 }, (_, step) => {
    const { x, y, depth } = pointOf(place, step / STEPS);
    const scale = VIEW_DISTANCE / (VIEW_DISTANCE - depth);
    return {
      transform: `translate(${x * scale}px, ${y * scale}px) scale(${scale})`,
      opacity: 0.62 + (0.38 * depth) / RADIUS,
    };
  });
}
