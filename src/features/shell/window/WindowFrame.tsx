import type { ReactNode } from "react";
import { IconGradients } from "../../../components/GlassIcons";
import { Tooltip } from "../../../components/Tooltip";
import { isTauri, maximizeWindow, minimizeWindow, resizeWindow, type ResizeDirection } from "../../../lib/api";
import { ThemeToggle } from "./ThemeToggle";

const EDGES: Record<ResizeDirection, string> = {
  North: "inset-x-2 top-0 h-1 cursor-ns-resize",
  South: "inset-x-2 bottom-0 h-1 cursor-ns-resize",
  East: "inset-y-2 right-0 w-1 cursor-ew-resize",
  West: "inset-y-2 left-0 w-1 cursor-ew-resize",
  NorthEast: "top-0 right-0 size-2 cursor-nesw-resize",
  NorthWest: "top-0 left-0 size-2 cursor-nwse-resize",
  SouthEast: "right-0 bottom-0 size-2 cursor-nwse-resize",
  SouthWest: "bottom-0 left-0 size-2 cursor-nesw-resize",
};
const DIRECTIONS = Object.keys(EDGES) as ResizeDirection[];

function WindowButton({
  label,
  className = "",
  onClick,
  children,
}: {
  label: string;
  className?: string;
  onClick(): void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      data-tooltip={label}
      onClick={onClick}
      className={`icon-button grid size-7 shrink-0 place-items-center rounded-md transition-[background-color,scale] duration-150 active:scale-90 ${className}`}
    >
      <svg
        aria-hidden
        className="icon"
        viewBox="0 0 16 16"
        width={14}
        height={14}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </button>
  );
}

export function WindowFrame({ children, onClose }: { children: ReactNode; onClose(): Promise<void> }) {
  const desktop = isTauri();
  const run = (action: () => Promise<void>) => void action().catch(console.error);
  return (
    <div className="relative flex h-full flex-col overflow-hidden" onContextMenu={(event) => event.preventDefault()}>
      <IconGradients />
      <header className="relative z-50 flex h-9 shrink-0 items-center gap-1 bg-surface pr-1.5 shadow-[inset_0_-1px_0_var(--line)]">
        <div data-tauri-drag-region={desktop ? "" : undefined} className="flex h-full flex-1 items-center px-3">
          <img
            className="pointer-events-none"
            src={new URL("../../../assets/mark.svg", import.meta.url).href}
            width={18}
            height={18}
            alt="Ganymede"
            draggable={false}
          />
        </div>
        <ThemeToggle />
        {desktop && (
          <>
            <WindowButton label="Minimize window" onClick={() => run(minimizeWindow)}>
              <path d="M3.5 12.5h9" />
            </WindowButton>
            <WindowButton label="Maximize or restore window" onClick={() => run(maximizeWindow)}>
              <rect x="3" y="3" width="10" height="10" rx="2.5" />
            </WindowButton>
            <WindowButton label="Close window" className="hover:bg-danger/20" onClick={() => run(onClose)}>
              <path d="m4 4 8 8M12 4l-8 8" />
            </WindowButton>
          </>
        )}
      </header>
      {children}
      {desktop &&
        DIRECTIONS.map((direction) => (
          <div
            key={direction}
            aria-hidden
            className={`absolute z-60 ${EDGES[direction]}`}
            onPointerDown={(event) => {
              if (event.button === 0) run(() => resizeWindow(direction));
            }}
          />
        ))}
      <Tooltip />
    </div>
  );
}
