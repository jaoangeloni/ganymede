import { boardItems, freePinCenter, scatterPins } from "./features/board/geometry";
import { anchorLink } from "./features/board/connections";
import { pinGrid } from "./features/board/pins";
import { dropOrphans, hasImageSize } from "./lib/library";
import type {
  BoardFolder,
  BoardLink,
  BoardNote,
  BoardShape,
  Box,
  Library,
  Pin,
  Point,
  Reference,
  Space,
  Viewport,
} from "./types";

export interface AppState {
  library: Library;
  spaceId: string;
  recent: string[];
}

type Board = Space["board"];

export const newSpace = (id: string, name = "Untitled project"): Space => ({
  id,
  name,
  board: { viewport: { x: 0, y: 0, scale: 1 }, pins: [] },
});

export const initialState: AppState = { spaceId: "", recent: [], library: { refs: {}, spaces: [] } };

export type Action =
  | { type: "space-opened"; id: string }
  | { type: "space-created"; id: string; name: string }
  | { type: "space-duplicated"; id: string; copyId: string }
  | { type: "space-renamed"; id: string; name: string }
  | { type: "space-deleted"; id: string }
  | {
      type: "refs-added";
      spaceId: string;
      refs: Reference[];
      at: Point;
      placementArea?: Pick<Box, "w" | "h">;
      scatter?: boolean;
    }
  | { type: "ref-renamed"; id: string; name: string }
  | { type: "ref-sized"; id: string; width: number; height: number }
  | { type: "pins-changed"; pins: Pin[] }
  | { type: "note-added"; note: BoardNote }
  | { type: "note-renamed"; id: string; name: string }
  | { type: "notes-changed"; notes: BoardNote[] }
  | { type: "shape-added"; shape: BoardShape }
  | { type: "shapes-changed"; shapes: BoardShape[] }
  | { type: "folder-created"; id: string; items: string[] }
  | { type: "folder-renamed"; id: string; name: string }
  | { type: "folder-moved"; id: string; beside: string; above: boolean }
  | { type: "items-filed"; ids: string[]; folderId: string | null; beside?: { id: string; above: boolean } }
  | { type: "board-reordered"; order: string[] }
  | { type: "board-linked"; link: BoardLink }
  | { type: "unpinned"; ids: string[] }
  | { type: "items-restored"; ids: string[]; board: Board; refs: Reference[] }
  | { type: "board-viewport-changed"; viewport: Viewport };

const itemIds = (board: Pick<Board, "pins" | "notes" | "shapes">) =>
  new Set([
    ...board.pins.map((pin) => pin.refId),
    ...(board.notes ?? []).map((note) => note.id),
    ...(board.shapes ?? []).map((shape) => shape.id),
  ]);

function fileItems(folders: BoardFolder[], ids: Set<string>, destination?: string | null) {
  return folders.map((folder) => {
    const items =
      folder.id === destination
        ? [...new Set([...folder.itemIds, ...ids])]
        : folder.itemIds.filter((id) => !ids.has(id));
    return items.length === folder.itemIds.length ? folder : { ...folder, itemIds: items };
  });
}

function moveBeside(order: string[], ids: Set<string>, target: string, after: boolean) {
  if (ids.has(target) || !order.includes(target)) return order;
  const moved = order.filter((id) => ids.has(id));
  const remaining = order.filter((id) => !ids.has(id));
  remaining.splice(remaining.indexOf(target) + Number(after), 0, ...moved);
  return remaining;
}

function updateLibrary(library: Library, spaceId: string, action: Action): Library {
  const { spaces } = library;
  const updateBoard = (update: (board: Board) => Board) => ({
    ...library,
    spaces: spaces.map((space) => {
      if (space.id !== spaceId) return space;
      const board = update(space.board);
      return board === space.board ? space : { ...space, board };
    }),
  });

  switch (action.type) {
    case "space-created": {
      const name = action.name.trim().slice(0, 100);
      if (!name || spaces.some((space) => space.id === action.id)) return library;
      return { ...library, spaces: [...spaces, newSpace(action.id, name)] };
    }

    case "space-duplicated": {
      const source = spaces.find((space) => space.id === action.id);
      if (!source || spaces.some((space) => space.id === action.copyId)) return library;
      return {
        ...library,
        spaces: [
          ...spaces,
          { ...source, id: action.copyId, name: `${source.name} copy`, board: structuredClone(source.board) },
        ],
      };
    }

    case "space-renamed": {
      const name = action.name.trim();
      if (!name) return library;
      return { ...library, spaces: spaces.map((space) => (space.id === action.id ? { ...space, name } : space)) };
    }

    case "space-deleted": {
      const remaining = spaces.filter((space) => space.id !== action.id);
      if (remaining.length === spaces.length) return library;
      return dropOrphans({ ...library, spaces: remaining });
    }

    case "refs-added": {
      const target = spaces.find((space) => space.id === action.spaceId);
      if (!target) return library;

      const { board } = target;
      const pinned = new Set(board.pins.map((pin) => pin.refId));
      const added = [...new Map(action.refs.map((ref) => [ref.id, ref])).values()].filter((ref) => !pinned.has(ref.id));
      if (!added.length) return library;

      const refs = { ...library.refs };
      const placed = added.map((ref) => {
        const saved = refs[ref.id];
        if (saved && !hasImageSize(saved) && hasImageSize(ref)) {
          refs[ref.id] = { ...saved, width: ref.width, height: ref.height };
        } else {
          refs[ref.id] ??= ref;
        }
        return refs[ref.id];
      });
      const { items } = boardItems(board, refs);
      const at =
        action.placementArea && placed.length === 1
          ? freePinCenter(placed[0], action.at, action.placementArea, items)
          : action.at;
      const pins = action.scatter ? scatterPins(placed, at, items) : pinGrid(placed, at);
      const next = { ...board, pins: [...board.pins, ...pins] };
      return { refs, spaces: spaces.map((space) => (space === target ? { ...space, board: next } : space)) };
    }

    case "ref-renamed": {
      const ref = library.refs[action.id];
      const title = action.name.trim();
      if (!ref || !title || ref.title === title) return library;
      return { ...library, refs: { ...library.refs, [action.id]: { ...ref, title } } };
    }

    case "ref-sized": {
      const ref = library.refs[action.id];
      if (!ref || hasImageSize(ref) || !hasImageSize(action)) return library;
      return {
        ...library,
        refs: { ...library.refs, [action.id]: { ...ref, width: action.width, height: action.height } },
      };
    }

    case "pins-changed": {
      const changed = new Map(action.pins.map((pin) => [pin.refId, pin]));
      return updateBoard((board) => ({
        ...board,
        pins: board.pins.map((pin) => changed.get(pin.refId) ?? pin),
      }));
    }

    case "note-added":
      return updateBoard((board) => ({ ...board, notes: [...(board.notes ?? []), action.note] }));

    case "note-renamed": {
      const title = action.name.trim();
      if (!title) return library;
      return updateBoard((board) => ({
        ...board,
        notes: board.notes?.map((note) => (note.id === action.id ? { ...note, title } : note)),
      }));
    }

    case "notes-changed": {
      const changed = new Map(action.notes.map((note) => [note.id, note]));
      return updateBoard((board) => ({
        ...board,
        notes: (board.notes ?? []).map((note) => changed.get(note.id) ?? note),
      }));
    }

    case "shape-added":
      return updateBoard((board) => ({ ...board, shapes: [...(board.shapes ?? []), action.shape] }));

    case "shapes-changed": {
      const changed = new Map(action.shapes.map((shape) => [shape.id, shape]));
      return updateBoard((board) => ({
        ...board,
        shapes: (board.shapes ?? []).map((shape) => changed.get(shape.id) ?? shape),
      }));
    }

    case "folder-created":
      return updateBoard((board) => {
        const valid = itemIds(board);
        const ids = new Set(action.items.filter((id) => valid.has(id)));
        const folder = { id: action.id, name: "Untitled folder", itemIds: [...ids] };
        return { ...board, folders: [folder, ...fileItems(board.folders ?? [], ids)] };
      });

    case "folder-renamed": {
      const name = action.name.trim();
      if (!name) return library;
      return updateBoard((board) => ({
        ...board,
        folders: board.folders?.map((folder) => (folder.id === action.id ? { ...folder, name } : folder)),
      }));
    }

    case "folder-moved":
      return updateBoard((board) => {
        const folders = board.folders ?? [];
        const byId = new Map(folders.map((folder) => [folder.id, folder]));
        if (!byId.has(action.id) || !byId.has(action.beside) || action.id === action.beside) return board;

        const order = moveBeside([...byId.keys()], new Set([action.id]), action.beside, !action.above);
        return { ...board, folders: order.flatMap((id) => byId.get(id) ?? []) };
      });

    case "items-filed":
      return updateBoard((board) => {
        const folders = board.folders ?? [];
        if (action.folderId !== null && !folders.some((folder) => folder.id === action.folderId)) return board;

        const valid = itemIds(board);
        const ids = new Set(action.ids.filter((id) => valid.has(id)));
        if (!ids.size) return board;

        let order = board.order;
        if (action.beside) {
          const { id, above } = action.beside;
          const parent = folders.find((folder) => folder.itemIds.includes(id))?.id ?? null;
          if (!valid.has(id) || ids.has(id) || parent !== action.folderId) return board;

          const bottomToTop = [...new Set([...(order ?? []).filter((item) => valid.has(item)), ...valid])];
          order = moveBeside(bottomToTop, ids, id, above);
        }

        return { ...board, order, folders: fileItems(folders, ids, action.folderId) };
      });

    case "board-reordered":
      return updateBoard((board) => ({ ...board, order: action.order }));

    case "board-linked": {
      const { link } = action;
      const { from, to } = link;
      if (from === to) return library;

      return updateBoard((board) => {
        const { links = [] } = board;
        const known = links.find((other) => other.from === from && other.to === to);
        if (known && !link.toSide) return board;

        const { byId } = boardItems(board, library.refs);
        const source = byId.get(from);
        const target = byId.get(to);
        if (!source || !target) return board;

        const anchored = anchorLink(link, source, target);
        const next = known
          ? links.map((other) => (other === known ? { ...anchored, id: known.id } : other))
          : [...links, anchored];
        return { ...board, links: next };
      });
    }

    case "unpinned": {
      const removed = new Set(action.ids);
      return dropOrphans(
        updateBoard((board) => ({
          ...board,
          pins: board.pins.filter((pin) => !removed.has(pin.refId)),
          notes: board.notes?.filter((note) => !removed.has(note.id)),
          shapes: board.shapes?.filter((shape) => !removed.has(shape.id)),
          order: board.order?.filter((id) => !removed.has(id)),
          folders: board.folders && fileItems(board.folders, removed).filter((folder) => !removed.has(folder.id)),
          links: board.links?.filter(({ id, from, to }) => !removed.has(id) && !removed.has(from) && !removed.has(to)),
        })),
      );
    }

    case "items-restored": {
      const { board, ids } = action;
      const selected = new Set(ids);
      const refs = { ...library.refs };
      for (const ref of action.refs) refs[ref.id] ??= ref;

      const restored = updateBoard((current) => {
        const restore = <T>(items: T[], removed: T[], identify: (item: T) => string) => {
          const existing = new Set(items.map(identify));
          return [...items, ...removed.filter((item) => selected.has(identify(item)) && !existing.has(identify(item)))];
        };
        const pins = restore(
          current.pins,
          board.pins.filter((pin) => refs[pin.refId]),
          (pin) => pin.refId,
        );
        const notes = restore(current.notes ?? [], board.notes ?? [], (note) => note.id);
        const shapes = restore(current.shapes ?? [], board.shapes ?? [], (shape) => shape.id);

        const items = itemIds({ pins, notes, shapes });
        const existing = itemIds(current);
        const folders = restore(current.folders ?? [], board.folders ?? [], (folder) => folder.id).map((folder) => {
          const previous = board.folders?.find((other) => other.id === folder.id);
          const returned = previous?.itemIds.filter(
            (id) => selected.has(id) && items.has(id) && !existing.has(id) && !folder.itemIds.includes(id),
          );
          return returned?.length ? { ...folder, itemIds: [...folder.itemIds, ...returned] } : folder;
        });

        const links = restore(current.links ?? [], board.links ?? [], (link) => link.id);
        for (const link of board.links ?? []) {
          if (links.some((other) => other.id === link.id)) continue;
          if ((selected.has(link.from) || selected.has(link.to)) && items.has(link.from) && items.has(link.to))
            links.push(link);
        }
        return {
          ...current,
          pins,
          notes,
          shapes,
          folders,
          links: links.filter((link) => items.has(link.from) && items.has(link.to)),
        };
      });
      return { ...restored, refs };
    }

    case "board-viewport-changed":
      return updateBoard((board) => ({ ...board, viewport: action.viewport }));

    default:
      return library;
  }
}

export function reducer(state: AppState, action: Action): AppState {
  const library = updateLibrary(state.library, state.spaceId, action);
  const selected = action.type === "space-created" || action.type === "space-opened" ? action.id : state.spaceId;
  const spaceId = library.spaces.find((space) => space.id === selected)?.id ?? library.spaces[0]?.id ?? "";
  const recent = recentAfter(state.recent, action, library !== state.library, spaceId);
  return library === state.library && spaceId === state.spaceId && recent === state.recent
    ? state
    : { library, spaceId, recent };
}

function recentAfter(recent: string[], action: Action, changed: boolean, spaceId: string) {
  if ((action.type === "space-opened" || action.type === "space-created") && recent[0] !== spaceId)
    return [spaceId, ...recent.filter((id) => id !== spaceId)];
  if (action.type === "space-deleted" && changed) return recent.filter((id) => id !== action.id);
  if (action.type === "space-duplicated" && changed && recent.includes(action.id))
    return recent.flatMap((id) => (id === action.id ? [id, action.copyId] : [id]));
  return recent;
}
