import { memo } from "react";
import { Picture } from "../../../components/Picture";
import { hasImageSize } from "../../../lib/library";
import type { BoardLink, Box, Point, Reference, Viewport } from "../../../types";
import { type boardItems, cornerOf, CORNERS, itemLabel, type Item } from "../geometry";
import { MAX_SCALE, pixelDensity } from "../camera";
import { NOTE, PIN, shapeColor } from "../pins";
import { BoardConnections } from "./BoardConnections";
import { CONNECTION_SIDES, type Linking } from "../connections";

export interface ReferenceArrival {
  id: string;
  from?: Point;
}

interface SceneProps {
  scene: ReturnType<typeof boardItems>;
  links: BoardLink[];
  view: Viewport;
  selection: string[];
  refs: Record<string, Reference>;
  live: Map<string, Item> | null;
  moving: boolean;
  resizing: boolean;
  editing: string | null;
  linking: Linking | null;
  draft: Box | null;
  noteAim: Point | null;
  arrival: ReferenceArrival | null;
  finishArrival(arrival: ReferenceArrival): void;
  finishText(id: string, text: string): void;
  selectItem(id: string, extend: boolean): void;
  onImageSize(id: string, width: number, height: number): void;
}

export function BoardScene({
  scene: { items, byId, stacking },
  links,
  view,
  selection,
  refs,
  live,
  moving,
  resizing,
  editing,
  linking,
  draft,
  noteAim,
  arrival,
  finishArrival,
  finishText,
  selectItem,
  onImageSize,
}: SceneProps) {
  const pixels = pixelDensity(view.scale);
  const picked = new Set(selection);
  const boxOf = (id: string) => live?.get(id) ?? byId.get(id);
  const depthOf = (id: string) => 2 * (stacking.get(id) ?? 0);
  const raised = 2 * items.length + 1;
  return (
    <div className="absolute top-0 left-0" style={{ translate: `${view.x}px ${view.y}px` }}>
      <div
        className="relative isolate origin-top-left"
        style={{
          zoom: MAX_SCALE,
          transform: `scale(${view.scale / MAX_SCALE})`,
        }}
      >
        <BoardConnections
          links={links}
          linking={linking}
          selected={picked}
          scale={view.scale}
          raised={raised}
          depthOf={depthOf}
          itemOf={boxOf}
          onSelect={selectItem}
        />
        {items.map((original) => {
          const item = live?.get(original.id) ?? original;
          const reference = refs[original.id];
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
              reference={reference}
              z={depthOf(original.id)}
              selected={picked.has(original.id)}
              lifted={held && moving}
              instant={resizing || (live?.size ?? 0) > 1}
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
              pixels={reference?.imageUrl === reference?.thumbUrl ? 0 : pixels}
              zoom={
                picked.has(item.id) || arriving || item.kind === "shape" || linking?.to?.id === item.id
                  ? view.scale
                  : undefined
              }
              arrival={arriving}
              offset={offset}
              finishArrival={finishArrival}
              onText={finishText}
              onSelect={selectItem}
              onImageSize={onImageSize}
            />
          );
        })}
        {draft && (
          <div
            aria-hidden
            className="board-shape pointer-events-none absolute top-0 left-0 rounded-(--corner)"
            style={{
              translate: `${draft.x}px ${draft.y}px`,
              width: draft.w,
              height: draft.h,
              "--corner": cornerOf(draft),
              zIndex: raised + 1,
              "--zoom": view.scale,
            }}
          />
        )}
        {noteAim && (
          <div
            aria-hidden
            className="note-paper pointer-events-none absolute top-0 left-0 animate-fade-in rounded-3xl opacity-60"
            style={{
              translate: `${noteAim.x - NOTE.w / 2}px ${noteAim.y - NOTE.w / 2}px`,
              width: NOTE.w,
              height: NOTE.w,
              zIndex: raised + 1,
              "--fold": `${Math.round(NOTE.w * NOTE.fold)}px`,
            }}
          >
            <div className="note-sheet absolute inset-0" />
          </div>
        )}
      </div>
    </div>
  );
}

const RESIZE_CORNERS = {
  nw: "top-(--grip) left-(--grip) -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize",
  ne: "top-(--grip) right-(--grip) translate-x-1/2 -translate-y-1/2 cursor-nesw-resize",
  sw: "bottom-(--grip) left-(--grip) -translate-x-1/2 translate-y-1/2 cursor-nesw-resize",
  se: "right-(--grip) bottom-(--grip) translate-x-1/2 translate-y-1/2 cursor-nwse-resize",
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
  instant: boolean;
  editing: boolean;
  target: boolean;
  controls: boolean;
  connecting: boolean;
  pixels: number;
  zoom?: number;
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
  instant,
  editing,
  target,
  controls,
  connecting,
  pixels,
  zoom,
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
        if (event.key === "Enter" && selected && note) return;
        event.preventDefault();
        onSelect(item.id, event.shiftKey);
      }}
      onAnimationEnd={(event) => {
        if (arrival && event.target === event.currentTarget && event.animationName === "pin-settle")
          finishArrival(arrival);
      }}
      className={`group absolute top-0 left-0 animate-place rounded-(--corner) will-change-transform ${offset ? "pin-transfer" : ""} ${arrival ? "pin-arrival" : ""}`}
      style={{
        translate: `${item.x}px ${item.y}px`,
        width: item.w,
        height: item.h,
        "--corner": cornerOf(item),
        zIndex: z,
        "--zoom": zoom,
        animationDelay: editing || arrival ? undefined : `${Math.min(z, 6) * 16}ms`,
        "--arrival-x": offset && `${offset.x}px`,
        "--arrival-y": offset && `${offset.y}px`,
      }}
    >
      <div
        className={`absolute inset-0 rounded-[inherit] ${instant ? "" : "transition-[rotate] duration-(--base)"}`}
        style={{
          rotate: `${item.angle}deg`,
          "--fold": `${Math.round(item.w * NOTE.fold)}px`,
          "--shape": shape?.color && shapeColor(shape),
        }}
      >
        <div
          data-lifted={lifted ? "" : undefined}
          data-outline={shape?.outline || undefined}
          className={`absolute inset-0 rounded-[inherit] ${note ? "note-paper" : shape ? "board-shape" : "pin-paper"} ${target ? "link-target" : ""} ${
            instant ? "" : "transition-shadow duration-(--base)"
          }`}
          style={{ padding: note || shape ? undefined : PIN.frame }}
        >
          {note ? (
            <div
              className="note-sheet absolute inset-0"
              style={{ "--frame": `${PIN.frame}px`, fontSize: note.fontSize ?? NOTE.fontSize }}
            >
              {editing ? (
                <textarea
                  spellCheck={false}
                  autoFocus
                  data-scroll
                  defaultValue={note.text}
                  placeholder="Write…"
                  onBlur={(event) => onText(item.id, event.currentTarget.value)}
                  onKeyDown={(event) => event.key === "Escape" && event.currentTarget.blur()}
                  className="note-text block size-full resize-none bg-transparent outline-none select-text placeholder:text-(--note-ink)/80"
                />
              ) : (
                <div data-scroll className="note-text size-full overflow-y-auto wrap-break-word whitespace-pre-wrap">
                  {note.text || <span className="opacity-80">Empty note</span>}
                </div>
              )}
            </div>
          ) : shape ? null : (
            reference && (
              <div className="print-image size-full rounded-[calc(var(--corner)/2)]">
                <Picture
                  reference={reference}
                  loading={hasImageSize(reference) ? "lazy" : "eager"}
                  resolution={(Math.max(item.w, item.h) - 2 * PIN.frame) * pixels}
                  alt={reference.alt ?? reference.title ?? ""}
                  fit="contain"
                  onSize={
                    !hasImageSize(reference) ? (width, height) => onImageSize(reference.id, width, height) : undefined
                  }
                />
              </div>
            )
          )}
        </div>
        {selected && !target && (
          <div aria-hidden className="board-selection pointer-events-none absolute inset-0">
            {controls &&
              !connecting &&
              CORNERS.map((corner) => (
                <span
                  key={corner}
                  data-corner={corner}
                  data-tooltip="Resize"
                  className={`board-grip pointer-events-auto absolute grid place-items-center ${RESIZE_CORNERS[corner]}`}
                />
              ))}
            {controls &&
              !instant &&
              CONNECTION_SIDES.map((side) => (
                <span
                  key={side}
                  data-handle={side}
                  data-tooltip="Drag to an edge to connect"
                  className={`board-grip pointer-events-auto absolute grid cursor-crosshair place-items-center ${PORTS[side]}`}
                />
              ))}
          </div>
        )}
      </div>
    </div>
  );
});
