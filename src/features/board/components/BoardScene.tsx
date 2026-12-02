import { memo } from "react";
import { needsSharp, Picture } from "../../../components/Picture";
import { hasImageSize } from "../../../lib/library";
import type { BoardLink, Box, Point, Reference, Viewport } from "../../../types";
import { CORNERS, itemLabel, type Item } from "../geometry";
import { pixelDensity } from "../camera";
import { NOTE, PIN } from "../pins";
import { BoardConnections } from "./BoardConnections";
import { CONNECTION_SIDES, type Linking } from "../connections";
import { ShapeLabel, ShapeOutline, ShapeSize } from "./BoardShape";

export interface ReferenceArrival {
  id: string;
  from?: Point;
}

interface SceneProps {
  items: Item[];
  links: BoardLink[];
  linked: Set<string>;
  view: Viewport;
  selection: string[];
  refs: Record<string, Reference>;
  stacking: Map<string, number>;
  live: Map<string, Item> | null;
  moving: boolean;
  resizing: boolean;
  editing: string | null;
  trashing: boolean;
  linking: Linking | null;
  draft: Box | null;
  noteAim: Point | null;
  arrival: ReferenceArrival | null;
  finishArrival(arrival: ReferenceArrival): void;
  finishText(id: string, text: string): void;
  selectItem(id: string, extend: boolean): void;
  onRemoveLink?: (id: string) => void;
  onImageSize(id: string, width: number, height: number): void;
}

export function BoardScene({
  items,
  links,
  linked,
  view,
  selection,
  refs,
  stacking,
  live,
  moving,
  resizing,
  editing,
  trashing,
  linking,
  draft,
  noteAim,
  arrival,
  finishArrival,
  finishText,
  selectItem,
  onRemoveLink,
  onImageSize,
}: SceneProps) {
  const pixels = pixelDensity(view.scale);
  const picked = new Set(selection);
  const byId = new Map(items.map((item) => [item.id, item]));
  const boxOf = (id: string) => live?.get(id) ?? byId.get(id);
  const depthOf = (id: string) => 2 * (stacking.get(id) ?? 0);
  const raised = 2 * items.length + 1;
  return (
    <div className="absolute top-0 left-0" style={{ translate: `${view.x}px ${view.y}px` }}>
      <div className="relative isolate origin-top-left" style={{ scale: view.scale, "--zoom": view.scale }}>
        <BoardConnections
          links={links}
          linking={linking}
          selected={picked}
          scale={view.scale}
          raised={raised}
          depthOf={depthOf}
          itemOf={boxOf}
          onRemove={onRemoveLink}
        />
        {items.map((original) => {
          const item = live?.get(original.id) ?? original;
          const held = live?.has(original.id) ?? false;
          const arriving = arrival?.id === item.id ? arrival : null;
          const from = arriving?.from;
          const offset = from && {
            x: (from.x - view.x) / view.scale - item.x - item.w / 2,
            y: (from.y - view.y) / view.scale - item.y - item.h / 2,
          };
          return (
            <ItemNode
              key={original.id}
              item={item}
              reference={refs[original.id]}
              z={depthOf(original.id)}
              selected={picked.has(original.id)}
              lifted={held && moving}
              linked={linked.has(original.id)}
              doomed={held && moving && trashing}
              instant={resizing}
              editing={editing === original.id}
              target={linking?.to?.id === original.id}
              controls={
                selection.length === 1 &&
                picked.has(original.id) &&
                !moving &&
                !editing &&
                Math.min(item.w, item.h) * view.scale >= 48
              }
              connecting={!!linking}
              pixels={pixels}
              arrival={arriving}
              offset={offset}
              finishArrival={finishArrival}
              onText={finishText}
              onSelect={selectItem}
              onImageSize={onImageSize}
            />
          );
        })}
        {draft && <ShapeOutline box={draft} z={raised + 1} />}
        {noteAim && (
          <div
            aria-hidden
            className="note-paper pointer-events-none absolute top-0 left-0 animate-fade-in rounded-lg opacity-60"
            style={{
              translate: `${noteAim.x - NOTE.w / 2}px ${noteAim.y - NOTE.w / 2}px`,
              width: NOTE.w,
              height: NOTE.w,
              zIndex: raised + 1,
              "--fold": `${Math.round(NOTE.w * NOTE.fold)}px`,
            }}
          >
            <NotePaper>
              <div className="note-card size-full" />
            </NotePaper>
          </div>
        )}
      </div>
    </div>
  );
}

const RESIZE_CORNERS = {
  nw: "top-0 left-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize",
  ne: "top-0 right-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize",
  sw: "bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize",
  se: "right-0 bottom-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize",
};
const PORTS = {
  top: "top-0 left-1/2 -translate-x-1/2 -translate-y-1/2",
  right: "top-1/2 right-0 translate-x-1/2 -translate-y-1/2",
  bottom: "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2",
  left: "top-1/2 left-0 -translate-x-1/2 -translate-y-1/2",
};

interface NodeProps {
  item: Item;
  reference: Reference | undefined;
  z: number;
  selected: boolean;
  lifted: boolean;
  linked: boolean;
  doomed: boolean;
  instant: boolean;
  editing: boolean;
  target: boolean;
  controls: boolean;
  connecting: boolean;
  pixels: number;
  arrival: ReferenceArrival | null;
  offset?: Point;
  finishArrival(arrival: ReferenceArrival): void;
  onText(id: string, text: string): void;
  onSelect(id: string, extend: boolean): void;
  onImageSize(id: string, width: number, height: number): void;
}

const ItemNode = memo(function ItemNode({
  item,
  reference,
  z,
  selected,
  lifted,
  linked,
  doomed,
  instant,
  editing,
  target,
  controls,
  connecting,
  pixels,
  arrival,
  offset,
  finishArrival,
  onText,
  onSelect,
  onImageSize,
}: NodeProps) {
  const note = item.kind === "note" ? item.source : null;
  const shape = item.kind === "shape" ? item.source : null;
  const label = itemLabel(item, reference);
  return (
    <div
      data-pin={item.id}
      role={editing ? "group" : "button"}
      aria-label={label}
      aria-pressed={editing ? undefined : selected}
      tabIndex={editing ? -1 : 0}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
        if (event.key === "Enter" && selected && (shape || note)) return;
        event.preventDefault();
        onSelect(item.id, event.shiftKey);
      }}
      onAnimationEnd={(event) => {
        if (arrival && event.target === event.currentTarget && event.animationName === "pin-settle")
          finishArrival(arrival);
      }}
      className={`group absolute top-0 left-0 animate-place rounded-lg focus-visible:outline-primary-ink ${offset ? "pin-transfer" : ""} ${arrival ? "pin-arrival" : ""}`}
      style={{
        translate: `${item.x}px ${item.y}px`,
        width: item.w,
        height: item.h,
        zIndex: z,
        animationDelay: editing || arrival ? undefined : `${Math.min(z, 6) * 16}ms`,
        "--arrival-x": offset && `${offset.x}px`,
        "--arrival-y": offset && `${offset.y}px`,
      }}
    >
      <div
        data-lifted={lifted ? "" : undefined}
        className={`absolute inset-0 rounded-[inherit] ${note ? "note-paper" : shape ? "board-shape" : "pin-paper"} ${target ? "link-target" : selected ? "selected" : ""} ${
          instant ? "" : "transition-[translate,scale,rotate,opacity,box-shadow,filter] duration-260 ease-swift"
        } ${doomed ? "scale-90 opacity-60" : lifted && !linked ? "-translate-y-1.5 scale-[1.04]" : ""}`}
        style={{
          rotate: `${item.angle}deg`,
          padding: note || shape ? undefined : PIN.frame,
          "--fold": `${Math.round(item.w * NOTE.fold)}px`,
        }}
      >
        {note ? (
          <NotePaper>
            <div className="note-card size-full overflow-hidden" style={{ fontSize: note.fontSize ?? NOTE.fontSize }}>
              {editing ? (
                <textarea
                  spellCheck={false}
                  autoFocus
                  data-scroll
                  defaultValue={note.text}
                  placeholder="Write…"
                  onBlur={(event) => onText(item.id, event.currentTarget.value)}
                  onKeyDown={(event) => event.key === "Escape" && event.currentTarget.blur()}
                  className="note-scroll note-text block size-full resize-none bg-transparent outline-none select-text placeholder:text-(--note-ink)/80"
                />
              ) : (
                <div
                  data-scroll
                  className="note-scroll note-text size-full overflow-y-auto wrap-break-word whitespace-pre-wrap"
                >
                  {note.text || <span className="opacity-80">Empty note</span>}
                </div>
              )}
            </div>
          </NotePaper>
        ) : shape ? (
          <ShapeLabel id={item.id} text={shape.text ?? ""} editing={editing} onText={onText} />
        ) : (
          reference && (
            <div className="relative size-full overflow-hidden rounded-sm bg-skeleton">
              <Picture
                reference={reference}
                sharp={needsSharp(reference, (item.w - 2 * PIN.frame) * pixels)}
                alt={reference.alt ?? reference.title ?? ""}
                fit="contain"
                onSize={
                  !hasImageSize(reference) ? (width, height) => onImageSize(reference.id, width, height) : undefined
                }
              />
            </div>
          )
        )}
        {controls &&
          !connecting &&
          CORNERS.map((corner) => (
            <span
              key={corner}
              aria-hidden
              data-corner={corner}
              data-tooltip="Resize"
              className={`board-grip absolute grid place-items-center ${RESIZE_CORNERS[corner]}`}
            >
              <span className="board-grip-mark rounded-[calc(2px/var(--zoom))] bg-surface" />
            </span>
          ))}
        {controls &&
          !instant &&
          CONNECTION_SIDES.map((side) => (
            <span
              key={side}
              aria-hidden
              data-handle={side}
              data-tooltip="Drag to an edge to connect"
              className={`board-grip group/port absolute grid cursor-crosshair place-items-center ${PORTS[side]}`}
            >
              <span className="board-grip-mark rounded-full bg-primary transition-transform duration-150 group-hover/port:scale-125" />
            </span>
          ))}
        {shape && instant && selected && <ShapeSize box={item} />}
      </div>
    </div>
  );
});

function NotePaper({ children }: { children: React.ReactNode }) {
  return (
    <div className="note-shadow">
      <div className="note-sheet absolute inset-0" style={{ "--frame": `${PIN.frame}px` }}>
        {children}
      </div>
    </div>
  );
}
