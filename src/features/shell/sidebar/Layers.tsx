import {
  memo,
  useRef,
  useState,
  type Dispatch,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
  type SetStateAction,
} from "react";
import { ContextMenu } from "../../../components/ContextMenu";
import { ElementIcons } from "../../../components/ElementIcons";
import { Icon } from "../../../components/Icon";
import { IconButton } from "../../../components/IconButton";
import { Reflow } from "../../../components/Reflow";
import { isFromWeb, newId } from "../../../lib/library";
import { closest, isEditable } from "../../../lib/platform";
import type { Action } from "../../../state";
import type { BoardFolder, Point, Reference } from "../../../types";
import { itemLabel, type Item } from "../../board/geometry";
import { LayerFolder } from "./LayerFolder";
import { LayerNameField } from "./LayerNameField";

const ICONS = { pin: "image", note: "note", shape: "rectangle" } as const;
const TOP_LEVEL = "root";
const LAYER_DRAG = "application/x-ganymede-layer";
type Dragged = { kind: "items"; ids: string[] } | { kind: "folder"; id: string };
type DropTarget = { id: string; at: "above" | "below" | "inside" };

interface Props {
  items: Item[];
  folders: BoardFolder[];
  refs: Record<string, Reference>;
  selection: string[];
  setSelection: Dispatch<SetStateAction<string[]>>;
  dispatch: Dispatch<Action>;
  onRemoveItems(ids: string[]): void;
}

export const Layers = memo(function Layers({
  items,
  folders,
  refs,
  selection,
  setSelection,
  dispatch,
  onRemoveItems,
}: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const [menu, setMenu] = useState<(Point & { id: string; folder: boolean; trigger: HTMLButtonElement | null }) | null>(
    null,
  );
  const dragging = useRef<Dragged | null>(null);
  const newFolder = useRef<HTMLButtonElement>(null);

  const picked = new Set(selection);
  const itemIds = new Set(items.map((item) => item.id));
  const parents = new Map(folders.flatMap((folder) => folder.itemIds.map((id) => [id, folder.id])));
  const grouped = new Map<string, Item[]>();
  for (const item of items) {
    const parent = parents.get(item.id) ?? TOP_LEVEL;
    const group = grouped.get(parent);
    if (group) group.push(item);
    else grouped.set(parent, [item]);
  }
  const selected = selection.filter((id) => itemIds.has(id));

  function openMenu(target: EventTarget, at?: Point) {
    const row = closest(target, "[data-row]");
    const id = row?.dataset.row;
    if (!row || !id || isEditable(target)) return false;
    const { left, bottom } = row.getBoundingClientRect();
    setMenu({
      ...(at ?? { x: left + 8, y: bottom }),
      id,
      folder: folders.some((folder) => folder.id === id),
      trigger:
        closest<HTMLButtonElement>(target, "button") ?? row.querySelector<HTMLButtonElement>("[data-layer-name]"),
    });
    return true;
  }

  function createFolder(ids: string[]) {
    const id = `folder:${newId()}`;
    dispatch({ type: "folder-created", id, items: ids });
    setEditing(id);
  }

  function removeItems(ids: string[]) {
    newFolder.current?.focus();
    onRemoveItems(ids);
  }

  function removeFolder(id: string) {
    removeItems([id, ...(folders.find((folder) => folder.id === id)?.itemIds ?? [])]);
  }

  function select(ids: string[], event: MouseEvent<HTMLButtonElement>) {
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
      setSelection((current) =>
        ids.every((id) => current.includes(id))
          ? current.filter((id) => !ids.includes(id))
          : [...new Set([...current, ...ids])],
      );
    } else {
      setSelection(ids);
    }
  }

  const startDrag = (event: DragEvent<HTMLButtonElement>, id: string, source: Dragged) => {
    dragging.current = source;
    event.dataTransfer.setData(LAYER_DRAG, id);
    event.dataTransfer.effectAllowed = "move";
  };
  const stopDrag = () => {
    dragging.current = null;
    setDropTarget(null);
  };

  function dropOn(folderId: string | null, rowId?: string) {
    const target = rowId ?? folderId ?? TOP_LEVEL;
    const position = (event: DragEvent<HTMLElement>, source: Dragged): DropTarget["at"] => {
      if (!rowId && source.kind === "items") return "inside";
      const rect = event.currentTarget.getBoundingClientRect();
      return event.clientY < rect.top + rect.height / 2 ? "above" : "below";
    };
    return {
      onDragOver(event: DragEvent<HTMLElement>) {
        const source = dragging.current;
        if (!source || (source.kind === "folder" && (rowId || !folderId))) return;
        event.preventDefault();
        event.stopPropagation();
        if (
          (source.kind === "folder" && source.id === folderId) ||
          (source.kind === "items" && rowId && source.ids.includes(rowId))
        ) {
          event.dataTransfer.dropEffect = "none";
          setDropTarget(null);
          return;
        }
        event.dataTransfer.dropEffect = "move";
        const at = position(event, source);
        setDropTarget((current) => (current?.id === target && current.at === at ? current : { id: target, at }));
      },
      onDragLeave(event: DragEvent<HTMLElement>) {
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
        setDropTarget((current) => (current?.id === target ? null : current));
      },
      onDrop(event: DragEvent<HTMLElement>) {
        const source = dragging.current;
        if (!source || (source.kind === "folder" && (rowId || !folderId))) return;
        event.preventDefault();
        event.stopPropagation();
        const above = position(event, source) === "above";
        if (source.kind === "folder" && folderId) {
          dispatch({ type: "folder-moved", id: source.id, beside: folderId, above });
        } else if (source.kind === "items") {
          dispatch({
            type: "items-filed",
            ids: source.ids,
            folderId,
            beside: rowId ? { id: rowId, above } : undefined,
          });
        }
        stopDrag();
      },
    };
  }

  function moveWithKey(
    event: KeyboardEvent<HTMLButtonElement>,
    order: string[],
    id: string,
    move: (beside: string, above: boolean) => void,
  ) {
    if (!event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
    event.preventDefault();
    const above = event.key === "ArrowUp";
    const beside = order[order.indexOf(id) + (above ? -1 : 1)];
    if (!beside) return;
    const row = event.currentTarget;
    move(beside, above);
    requestAnimationFrame(() => row.focus({ preventScroll: true }));
  }

  function dropLine(id: string) {
    if (dropTarget?.id !== id || dropTarget.at === "inside") return null;
    return (
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-x-1 z-10 h-0.5 rounded-full bg-primary ${dropTarget.at === "above" ? "top-0" : "bottom-0"}`}
      />
    );
  }

  const renderItem = (item: Item) => {
    const label = itemLabel(item, refs[item.id]).split(/\r?\n/, 1)[0];
    const folderId = parents.get(item.id) ?? null;
    const isSelected = picked.has(item.id);
    const renameable = item.kind !== "shape";
    const renaming = renameable && editing === item.id;
    const beginRename = () => setEditing(item.id);
    const web = item.kind === "pin" && isFromWeb(refs[item.id]);
    const icon = <Icon name={web ? "webImage" : ICONS[item.kind]} size={20} />;
    const labelClass = "flex h-full min-w-0 flex-1 items-center gap-2 rounded-xl px-2";
    return (
      <li
        key={item.id}
        data-row={item.id}
        {...dropOn(folderId, item.id)}
        className={`group relative flex h-8 min-w-0 items-center rounded-xl data-leaving:animate-row-out ${isSelected ? "glass-selected" : "glass-hover"}`}
      >
        {dropLine(item.id)}
        {renaming ? (
          <div className={labelClass}>
            {icon}
            <LayerNameField
              label={item.kind === "note" ? "Note name" : "Image name"}
              name={label}
              onFinish={(name) => {
                if (name.trim() !== label)
                  dispatch({ type: item.kind === "note" ? "note-renamed" : "ref-renamed", id: item.id, name });
                setEditing(null);
              }}
            />
          </div>
        ) : (
          <button
            type="button"
            data-layer-name
            data-tooltip={label}
            aria-pressed={isSelected}
            aria-description={web ? "From the web" : undefined}
            aria-keyshortcuts={renameable ? "F2 Delete Alt+ArrowUp Alt+ArrowDown" : "Delete Alt+ArrowUp Alt+ArrowDown"}
            draggable
            onClick={(event) => select([item.id], event)}
            onDoubleClick={renameable ? beginRename : undefined}
            onKeyDown={(event) => {
              if (event.key === "Delete") {
                event.preventDefault();
                removeItems(isSelected ? selected : [item.id]);
                return;
              }
              if (event.key === "F2" && renameable) beginRename();
              moveWithKey(
                event,
                (grouped.get(folderId ?? TOP_LEVEL) ?? []).map((entry) => entry.id),
                item.id,
                (id, above) => {
                  dispatch({ type: "items-filed", ids: [item.id], folderId, beside: { id, above } });
                },
              );
            }}
            onDragStart={(event) => {
              if (!isSelected) setSelection([item.id]);
              startDrag(event, item.id, { kind: "items", ids: isSelected ? selected : [item.id] });
            }}
            onDragEnd={stopDrag}
            className={`${labelClass} cursor-grab text-left text-sm active:cursor-grabbing`}
          >
            {icon}
            <span className="truncate">{label}</span>
          </button>
        )}
        {renameable && (
          <IconButton
            icon="pencil"
            label={`Rename ${label}`}
            size={14}
            onClick={beginRename}
            className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 before:hidden hover:brightness-110"
          />
        )}
      </li>
    );
  };

  return (
    <section
      aria-label="Elements"
      {...dropOn(null)}
      onContextMenu={(event) => {
        if (openMenu(event.target, { x: event.clientX, y: event.clientY })) event.preventDefault();
      }}
      onKeyDown={(event) => {
        if ((event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) && openMenu(event.target))
          event.preventDefault();
      }}
      className={`flex min-h-0 flex-1 flex-col pt-1 transition-colors ${dropTarget?.id === TOP_LEVEL ? "bg-primary/10" : ""}`}
    >
      <div className="flex min-h-10 shrink-0 items-center justify-between gap-1 pr-2 pl-4">
        <h2 className="text-xs font-semibold text-muted">Elements</h2>
        <IconButton ref={newFolder} icon="plus" label="New folder" onClick={() => createFolder(selected)} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-auto px-2 pt-1 pb-1">
        <Reflow className="space-y-0.5">
          {folders.map((folder) => {
            const children = grouped.get(folder.id) ?? [];
            const ids = children.map((item) => item.id);
            const count = ids.filter((id) => picked.has(id)).length;
            return (
              <li
                key={folder.id}
                {...dropOn(folder.id)}
                className={`relative rounded-xl transition-colors ${dropTarget?.id === folder.id && dropTarget.at === "inside" ? "bg-primary/10 ring-1 ring-primary" : ""}`}
              >
                {dropLine(folder.id)}
                <LayerFolder
                  folder={folder}
                  editing={editing === folder.id}
                  selected={count === 0 ? picked.has(folder.id) : count === ids.length ? true : "mixed"}
                  count={ids.length}
                  onSelect={(event) => select([folder.id, ...ids], event)}
                  onEdit={() => setEditing(folder.id)}
                  onRename={(name) => {
                    if (name.trim() !== folder.name) dispatch({ type: "folder-renamed", id: folder.id, name });
                    setEditing(null);
                  }}
                  onRemove={() => removeFolder(folder.id)}
                  onDragStart={(event) => startDrag(event, folder.id, { kind: "folder", id: folder.id })}
                  onDragEnd={stopDrag}
                  onMove={(event) =>
                    moveWithKey(
                      event,
                      folders.map((entry) => entry.id),
                      folder.id,
                      (beside, above) => {
                        dispatch({ type: "folder-moved", id: folder.id, beside, above });
                      },
                    )
                  }
                >
                  {children.map(renderItem)}
                </LayerFolder>
              </li>
            );
          })}
          {grouped.get(TOP_LEVEL)?.map(renderItem)}
        </Reflow>
        {!items.length && !folders.length && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 pb-16 text-xs text-muted">
            <ElementIcons size={28} />
            No elements yet
          </div>
        )}
      </div>
      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          onClose={() => {
            menu.trigger?.focus({ preventScroll: true });
            setMenu(null);
          }}
          entries={[
            ...(!menu.folder && selected.length > 1 && selected.includes(menu.id)
              ? [{ label: "Group selection", icon: "folder" as const, onSelect: () => createFolder(selected) }]
              : []),
            {
              label: menu.folder ? "Remove folder" : "Remove from the canvas",
              icon: "trash",
              onSelect: () => {
                if (menu.folder) removeFolder(menu.id);
                else removeItems([menu.id]);
              },
            },
          ]}
        />
      )}
    </section>
  );
});
