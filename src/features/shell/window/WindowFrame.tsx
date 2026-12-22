import type { ReactNode } from "react";
import { IconGradients } from "../../../components/GlassIcons";
import { IconButton } from "../../../components/IconButton";
import { Tooltip } from "../../../components/Tooltip";
import { isTauri, maximizeWindow, minimizeWindow, resizeWindow, type ResizeDirection } from "../../../lib/api";
import { AppMenu } from "./AppMenu";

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

export function WindowFrame({ children, onClose }: { children: ReactNode; onClose(): Promise<void> }) {
  const desktop = isTauri();
  const run = (action: () => Promise<void>) => void action().catch(console.error);
  return (
    <div className="relative flex h-full flex-col overflow-hidden" onContextMenu={(event) => event.preventDefault()}>
      <IconGradients />
      <header className="relative z-50 flex h-10 shrink-0 items-center gap-1 bg-surface px-2 inset-shadow-[0_-1px_var(--line)]">
        <AppMenu />
        <div data-tauri-drag-region={desktop ? "" : undefined} className="h-full flex-1" />
        {desktop && (
          <>
            <IconButton icon="minimize" label="Minimize window" onClick={() => run(minimizeWindow)} />
            <IconButton icon="maximize" label="Maximize or restore window" onClick={() => run(maximizeWindow)} />
            <IconButton icon="close" label="Close window" className="window-close" onClick={() => run(onClose)} />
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
