import { anchorLink } from "../features/board/connections";
import { boardItems } from "../features/board/geometry";
import { pinGrid } from "../features/board/pins";
import { newSpace } from "../state";
import type { Reference, Space } from "../types";

export interface SavedValue {
  kind: string;
  scope: string;
  id: string;
  value: unknown;
}

type Refs = Record<string, Reference>;
type Collection = { spaceId?: string; refIds: string[] };
type Node = { kind: "ref"; refId: string } | { kind: "collection"; collectionId: string };
type View = { kind: "home" | "space" | "collection"; id?: string };
type Session = { approved?: Reference[]; target?: { spaceId?: string; collectionId?: string } };

export function recoverLegacy(saved: SavedValue[], refs: Refs, current: Space[], active: unknown) {
  const spaces = [...current];
  const collections = new Map<string, Collection>();
  const collectionOwner = new Map<string, string>();
  const loose = new Map<string, Set<string>>();
  const remember = (spaceId: string, ids: string[]) =>
    loose.set(spaceId, new Set([...(loose.get(spaceId) ?? []), ...ids]));

  for (const { kind, scope, id, value } of saved) {
    if (kind === "space") {
      const { refIds } = value as { refIds?: string[] };
      if (refIds?.length) remember(id, refIds);
    }
    if (kind === "collection") collections.set(id, value as Collection);
    if (kind === "node") {
      const node = value as Node;
      if (node.kind === "ref") remember(scope, [node.refId]);
      else collectionOwner.set(node.collectionId, scope);
    }
  }
  const metaOf = (id: string) => saved.find((entry) => entry.kind === "meta" && entry.id === id)?.value;
  const session = metaOf("session") as Session | undefined;
  const view = metaOf("view") as View | undefined;
  const approved = session?.approved ?? [];

  if (!spaces.length && (collections.size || loose.size || approved.length))
    spaces.push(newSpace("inicio", "My project"));
  const existing = (id: unknown) => spaces.find((space) => space.id === id)?.id;
  const spaceOfCollection = (id = "") => existing(collections.get(id)?.spaceId) ?? collectionOwner.get(id);

  const lastView = view?.kind === "collection" ? spaceOfCollection(view.id) : view?.id;
  const spaceId = existing(active ?? lastView) ?? spaces[0]?.id ?? "";

  for (const [id, { refIds }] of collections) remember(existing(spaceOfCollection(id)) ?? spaceId, refIds);
  if (approved.length) {
    for (const ref of approved) refs[ref.id] ??= ref;
    remember(
      existing(session?.target?.spaceId ?? spaceOfCollection(session?.target?.collectionId)) ?? spaceId,
      approved.map((ref) => ref.id),
    );
  }

  return {
    spaceId,
    spaces: spaces.map((space) => anchorLinks(pinLoose(space, [...(loose.get(space.id) ?? [])], refs), refs)),
  };
}

function pinLoose(space: Space, ids: string[], refs: Refs): Space {
  const { board } = space;
  const pinned = new Set(board.pins.map((pin) => pin.refId));
  const recovered = ids.flatMap((id) => (pinned.has(id) ? [] : (refs[id] ?? [])));
  if (!recovered.length) return space;

  const items = [...board.pins, ...(board.notes ?? []), ...(board.shapes ?? [])];
  const { x, y, scale } = board.viewport;
  const left = items.length ? Math.max(...items.map((item) => item.x + item.w)) + 96 : (340 - x) / scale;
  const top = items.length ? Math.min(...items.map((item) => item.y)) : (110 - y) / scale;
  const grid = pinGrid(recovered, { x: 0, y: 0 });
  const [dx, dy] = [left - grid[0].x, top - grid[0].y];
  const pins = grid.map((pin) => ({ ...pin, x: Math.round(pin.x + dx), y: Math.round(pin.y + dy) }));
  return { ...space, board: { ...board, pins: [...board.pins, ...pins] } };
}

function anchorLinks(space: Space, refs: Refs): Space {
  const { links } = space.board;
  if (!links?.some((link) => !link.fromSide || !link.toSide)) return space;
  const { byId } = boardItems(space.board, refs);
  const anchored = links.map((link) => {
    const [from, to] = [byId.get(link.from), byId.get(link.to)];
    return from && to ? anchorLink(link, from, to) : link;
  });
  return { ...space, board: { ...space.board, links: anchored } };
}
