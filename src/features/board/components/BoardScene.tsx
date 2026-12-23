import { memo, useMemo, useSyncExternalStore } from "react";
import { Picture } from "../../../components/Picture";
import { hasImageSize } from "../../../lib/library";
import type { BoardLink, Box, Point, Reference, Viewport } from "../../../types";
import { type boardItems, cornerOf, CORNERS, itemLabel, overlaps, type Item } from "../geometry";
import { MAX_SCALE, nearby, pixelDensity, rasterScale } from "../camera";
import { NOTE, PIN, shapeColor } from "../pins";
import { BoardConnections } from "./BoardConnections";
import { CONNECTION_SIDES, type Linking } from "../connections";

interface ItemsProps {
  scene: ReturnType<typeof boardItems>;
  links: BoardLink[];
  near: Box;
  scale: number;
  settled: number;
  raster: number;
  selection: string[];
  refs: Record<string, Reference>;
  live: Map<string, Item> | null;
  moving: boolean;
  resizing: boolean;
  editing: string | null;
  linking: Linking | null;
  draft: Box | null;
  noteAim: Point | null;
  scanning?: string;
  finishText(id: string, text: string): void;
  selectItem(id: string, extend: boolean): void;
  onImageSize(id: string, width: number, height: number): void;
}

interface SceneProps extends Omit<ItemsProps, "near" | "scale" | "raster"> {
  view: Viewport;
  cursor: string;
}

const onResize = (changed: () => void) => {
  window.addEventListener("resize", changed);
  return () => window.removeEventListener("resize", changed);
};

export function BoardScene({ view, cursor, ...props }: SceneProps) {
  useSyncExternalStore(onResize, () => `${window.innerWidth} ${window.innerHeight}`);
  const { x, y, w, h } = nearby(view);
  const near = useMemo(() => ({ x, y, w, h }), [x, y, w, h]);
  const raster = rasterScale(view.scale, props.settled);
  return (
    <div
      data-single={props.selection.length === 1 || undefined}
      className={`absolute top-0 left-0 ${cursor}`}
      style={{ translate: `${view.x}px ${view.y}px` }}
    >
      <div
        className="relative isolate origin-top-left"
        style={{ zoom: raster, transform: `scale(${view.scale / raster})` }}
      >
        <Items {...props} near={near} scale={view.scale} raster={raster} />
      </div>
    </div>
  );
}

const Items = memo(function Items({
  scene: { items, byId, stacking },
  links,
  near,
  scale,
  settled,
  raster,
  selection,
  refs,
  live,
  moving,
  resizing,
  editing,
  linking,
  draft,
  noteAim,
  scanning,
  finishText,
  selectItem,
  onImageSize,
}: ItemsProps) {
  const pixels = pixelDensity(settled);
  const picked = new Set(selection);
  const boxOf = (id: string) => live?.get(id) ?? byId.get(id);
  const depthOf = (id: string) => 2 * (stacking.get(id) ?? 0);
  const raised = 2 * items.length + 1;
  return (
    <>
      <BoardConnections
        links={links}
        linking={linking}
        selected={picked}
        scale={scale}
        raised={raised}
        depthOf={depthOf}
        itemOf={boxOf}
        onSelect={selectItem}
      />
      {items.map((original) => {
        const item = live?.get(original.id) ?? original;
        const reference = refs[original.id];
        const held = live?.has(original.id) ?? false;
        return (
          <ItemNode
            key={original.id}
            item={item}
            away={editing !== original.id && !overlaps(item, near)}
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
              Math.min(item.w, item.h) * scale >= 48
            }
            connecting={!!linking}
            pixels={pixels}
            textZoom={original.kind === "note" ? MAX_SCALE / raster : 1}
            zoom={picked.has(item.id) || item.kind === "shape" || linking?.to?.id === item.id ? scale : undefined}
            scanning={scanning === item.id}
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
            "--zoom": scale,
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
    </>
  );
});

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
  away: boolean;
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
  textZoom: number;
  zoom?: number;
  scanning: boolean;
  onText(id: string, text: string): void;
  onSelect(id: string, extend: boolean): void;
  onImageSize(id: string, width: number, height: number): void;
}

const ItemNode = memo(function ItemNode({
  item,
  away,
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
  textZoom,
  zoom,
  scanning,
  onText,
  onSelect,
  onImageSize,
}: NodeProps) {
  const note = item.kind === "note" ? item.source : null;
  const shape = item.kind === "shape" ? item.source : null;
  const label = itemLabel(item, reference);
  const text = { zoom: textZoom, scale: 1 / textZoom, width: `${textZoom * 100}%`, height: `${textZoom * 100}%` };
  return (
    <div
      data-pin={item.id}
      data-away={away || undefined}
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
      className="group absolute top-0 left-0 rounded-(--corner) will-change-transform not-data-flying:data-away:hidden data-leaving:animate-burst"
      style={{
        translate: `${item.x}px ${item.y}px`,
        width: item.w,
        height: item.h,
        "--corner": cornerOf(item),
        zIndex: z,
        "--zoom": zoom,
      }}
    >
      <div
        data-lifted={(lifted && !instant) || undefined}
        data-still={instant || undefined}
        className="board-paper absolute inset-0 rounded-[inherit]"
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
                  style={text}
                  className="note-text block origin-top-left resize-none bg-transparent outline-none select-text placeholder:text-(--note-ink)/80"
                />
              ) : (
                <div
                  data-scroll
                  style={text}
                  className="note-text origin-top-left overflow-y-auto wrap-break-word whitespace-pre-wrap"
                >
                  {note.text || <span className="opacity-80">Empty note</span>}
                </div>
              )}
            </div>
          ) : shape ? null : (
            reference && (
              <div className="print-image size-full rounded-[calc(var(--corner)/2)]">
                <Picture
                  reference={reference}
                  loading={away && hasImageSize(reference) ? "lazy" : "eager"}
                  resolution={away ? 0 : (Math.max(item.w, item.h) - 2 * PIN.frame) * pixels}
                  alt={reference.alt ?? reference.title ?? ""}
                  fit="contain"
                  onSize={
                    !hasImageSize(reference) ? (width, height) => onImageSize(reference.id, width, height) : undefined
                  }
                />
                {scanning && <span aria-hidden className="sheen" />}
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
