import { useState, type MouseEvent } from "react";
import type { MenuEntry } from "../../../components/ContextMenu";
import { openExternal } from "../../../lib/api";
import { closest, MOD } from "../../../lib/platform";
import type { Box, Point, Reference } from "../../../types";
import { shapeAt, type Item } from "../geometry";
import type { Restack } from "../pins";

interface ItemActions {
  item: Item;
  reference?: Reference;
  count: number;
  edit(): void;
  preview(): void;
  layer(how: Restack): () => void;
  remove(): void;
}

function itemMenu({ item, reference, count, edit, preview, layer, remove }: ItemActions): MenuEntry[] {
  const entries: MenuEntry[] = [];
  if (item.kind === "note" || item.kind === "shape") {
    entries.push({ label: "Edit", icon: "pencil", hint: "Double-click", onSelect: edit }, "separator");
  }
  if (item.kind === "pin") {
    entries.push({ label: "Enlarge", icon: "eye", hint: "Double-click", onSelect: preview });
    const url = reference?.sourceUrl;
    if (url) entries.push({ label: "Open original page", icon: "external", onSelect: () => openExternal(url) });
    entries.push("separator");
  }
  return entries.concat(
    { label: "Bring to front", icon: "top", hint: `${MOD}}`, onSelect: layer("front") },
    { label: "Bring forward", icon: "raise", hint: `${MOD}]`, onSelect: layer("forward") },
    { label: "Send backward", icon: "lower", hint: `${MOD}[`, onSelect: layer("backward") },
    { label: "Send to back", icon: "bottom", hint: `${MOD}{`, onSelect: layer("back") },
    "separator",
    {
      label: count > 1 ? `Remove ${count} from the canvas` : "Remove from the canvas",
      icon: "trash",
      hint: "Del",
      onSelect: remove,
    },
  );
}

interface Options {
  refs: Record<string, Reference>;
  itemOf(id: string): Item | undefined;
  selection: string[];
  setSelection(ids: string[]): void;
  worldOf(event: MouseEvent): Point;
  onSearch(): void;
  onConnect(ids: string[]): boolean;
  onNote(at: Point): void;
  onShape(box: Box): void;
  onEdit(id: string): void;
  onPreview(id: string): void;
  onReorder(ids: string[], how: Restack): void;
  onRemove(ids: string[]): void;
}

export function useBoardMenu({
  refs,
  itemOf,
  selection,
  setSelection,
  worldOf,
  onSearch,
  onConnect,
  onNote,
  onShape,
  onEdit,
  onPreview,
  onReorder,
  onRemove,
}: Options) {
  const [menu, setMenu] = useState<{ x: number; y: number; entries: MenuEntry[] } | null>(null);
  const onDoubleClick = (event: MouseEvent) => {
    if (closest(event.target, "textarea, button, [role=toolbar], [data-link], [data-handle], [data-corner]")) return;
    const id = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-pin]")?.dataset.pin;
    const item = id ? itemOf(id) : undefined;
    if (item?.kind === "note" || item?.kind === "shape") onEdit(item.id);
    if (item?.kind === "pin") onPreview(item.id);
  };

  const onContextMenu = (event: MouseEvent) => {
    if (closest(event.target, "input, textarea, [data-search], [data-note-tools], [role=toolbar]")) return;
    event.preventDefault();
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const link = hit?.closest<SVGElement>("[data-link]")?.dataset.link;
    const id = hit?.closest<HTMLElement>("[data-pin]")?.dataset.pin;
    const item = id ? itemOf(id) : undefined;
    const at = { x: event.clientX, y: event.clientY };
    if (link) {
      setSelection([link]);
      return setMenu({
        ...at,
        entries: [{ label: "Remove connection", icon: "trash", hint: "Del", onSelect: () => onRemove([link]) }],
      });
    }
    if (!item) {
      const point = worldOf(event);
      return setMenu({
        ...at,
        entries: [
          { label: "Find references", icon: "search", hint: `${MOD}K`, onSelect: onSearch },
          { label: "New note here", icon: "note", hint: `${MOD}N`, onSelect: () => onNote(point) },
          { label: "New rectangle here", icon: "rectangle", onSelect: () => onShape(shapeAt(point)) },
        ],
      });
    }
    const picked = selection.includes(item.id) ? selection : [item.id];
    if (picked !== selection) setSelection(picked);
    setMenu({
      ...at,
      entries: [
        ...(picked.length === 2 && picked.every((id) => itemOf(id))
          ? [{ label: "Connect selection", icon: "connect" as const, hint: "L", onSelect: () => onConnect(picked) }]
          : []),
        ...itemMenu({
          item,
          reference: refs[item.id],
          count: picked.length,
          edit: () => onEdit(item.id),
          preview: () => onPreview(item.id),
          layer: (how) => () => onReorder(picked, how),
          remove: () => {
            onRemove(picked);
            setSelection([]);
          },
        }),
      ],
    });
  };

  return { menu, onDoubleClick, onContextMenu, closeMenu: () => setMenu(null) };
}
