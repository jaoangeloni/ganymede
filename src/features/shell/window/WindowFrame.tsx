import type { ReactNode } from "react";
import { IconButton } from "../../../components/IconButton";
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
const DIRECTIONS = ["North", "South", "East", "West", "NorthEast", "NorthWest", "SouthEast", "SouthWest"] as const;

export function WindowFrame({ children, onClose }: { children: ReactNode; onClose(): Promise<void> }) {
  const desktop = isTauri();
  const run = (action: () => Promise<void>) => void action().catch(console.error);
  return (
    <div className="relative flex h-full flex-col overflow-hidden" onContextMenu={(event) => event.preventDefault()}>
      <header className="relative z-50 flex h-9 shrink-0 items-center gap-1 border-b border-line bg-surface pr-1.5">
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
            <IconButton icon="minus" label="Minimize window" className="size-7" onClick={() => run(minimizeWindow)} />
            <IconButton
              icon="maximize"
              label="Maximize or restore window"
              size={14}
              className="size-7"
              onClick={() => run(maximizeWindow)}
            />
            <IconButton
              icon="close"
              label="Close window"
              className="size-7 hover:bg-danger/20 hover:text-danger"
              onClick={() => run(onClose)}
            />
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
