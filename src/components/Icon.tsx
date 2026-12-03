import {
  faAnglesDown,
  faAnglesUp,
  faArrowDown,
  faArrowPointer,
  faArrowUp,
  faCheck,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faCircleHalfStroke,
  faCopy,
  faEllipsis,
  faExpand,
  faEye,
  faFolder,
  faImage,
  faLayerGroup,
  faLink,
  faMagnifyingGlass,
  faMinus,
  faNoteSticky,
  faPencil,
  faPlus,
  faSquare,
  faTableColumns,
  faTrashCan,
  faTurnDown,
  faUpRightFromSquare,
  faWindowMaximize,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import type { ReactNode } from "react";

const ICONS = {
  down: faChevronDown,
  enter: faTurnDown,
  check: faCheck,
  minus: faMinus,
  maximize: faWindowMaximize,
  close: faXmark,
  external: faUpRightFromSquare,
  plus: faPlus,
  raise: faArrowUp,
  lower: faArrowDown,
  top: faAnglesUp,
  bottom: faAnglesDown,
  cursor: faArrowPointer,
  fit: faExpand,
  left: faChevronLeft,
  right: faChevronRight,
  connect: faLink,
  search: faMagnifyingGlass,
  eye: faEye,
  copy: faCopy,
  pencil: faPencil,
  trash: faTrashCan,
  sidebar: faTableColumns,
  image: faImage,
  rectangle: faSquare,
  folder: faFolder,
  note: faNoteSticky,
  more: faEllipsis,
  theme: faCircleHalfStroke,
  project: faLayerGroup,
};

export type IconName = keyof typeof ICONS;

const ACCENTS: Partial<Record<IconName, ReactNode>> = {
  image: <circle cx={128} cy={160} r={52} />,
  sidebar: <rect x={60} y={156} width={136} height={264} />,
  theme: <circle cx={256} cy={256} r={196} />,
  note: <path d="M270 300h124L270 426Z" />,
};

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  const [width, height, , , path] = ICONS[name].icon;
  const accent = ACCENTS[name];
  return (
    <svg
      className={name === "note" || name === "folder" ? "icon icon-gold" : "icon"}
      viewBox={`-32 -32 ${width + 64} ${height + 64}`}
      width={size}
      height={size}
      style={name === "enter" ? { rotate: "90deg" } : undefined}
      aria-hidden
    >
      {accent && <g fill="currentColor">{accent}</g>}
      <path
        d={path as string}
        fill="var(--icon-fill-color)"
        stroke="currentColor"
        strokeWidth={30}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SearchIcon({ className = "" }: { className?: string }) {
  return (
    <span className={`search-icon ${className}`}>
      <Icon name="search" size={15} />
    </span>
  );
}
