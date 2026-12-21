import {
  faChevronLeft,
  faChevronRight,
  faEllipsis,
  faExpand,
  faFont,
  faMinus,
  faPause,
  faPlay,
  faPlus,
  faTurnDown,
  faUpRightFromSquare,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { glassIcons } from "./GlassIcons";

const ICONS = {
  enter: faTurnDown,
  minus: faMinus,
  pause: faPause,
  play: faPlay,
  close: faXmark,
  external: faUpRightFromSquare,
  plus: faPlus,
  fit: faExpand,
  left: faChevronLeft,
  right: faChevronRight,
  font: faFont,
  more: faEllipsis,
  ...glassIcons,
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  const icon = ICONS[name];
  if (!("icon" in icon)) {
    return (
      <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden>
        {icon}
      </svg>
    );
  }
  const [width, height, , , path] = icon.icon;
  return (
    <svg
      className="icon"
      viewBox={`0 0 ${width} ${height}`}
      width={size}
      height={size}
      style={name === "enter" ? { rotate: "90deg" } : undefined}
      aria-hidden
    >
      <path d={path as string} fill="currentColor" />
    </svg>
  );
}
