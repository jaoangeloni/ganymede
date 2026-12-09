import { pinGrid } from "../features/board/pins";
import { boardItems } from "../features/board/geometry";
import { anchorLink } from "../features/board/connections";
import { initialState, newSpace, type AppState } from "../state";
import type { Reference, Space } from "../types";
import { isTauri, loadRows, writeRows, type Key, type Row } from "./api";
import { dropOrphans } from "./library";

type SavedSpace = Space & { refIds?: string[] };
type LegacyCollection = { spaceId?: string; refIds: string[] };
type LegacyNode = { kind: "ref"; refId: string } | { kind: "collection"; collectionId: string };
type LegacyView = { kind: "home" | "space" | "collection"; id?: string };
type LegacySession = { approved?: Reference[]; target?: { spaceId?: string; collectionId?: string } };

function placeRecovered(space: Space, references: Reference[]): Space {
  if (!references.length) return space;
  const { board } = space;
  const items = [...board.pins, ...(board.notes ?? []), ...(board.shapes ?? [])];
  const { x, y, scale } = board.viewport;
  const left = items.length ? Math.max(...items.map((item) => item.x + item.w)) + 96 : (340 - x) / scale;
  const top = items.length ? Math.min(...items.map((item) => item.y)) : (110 - y) / scale;
  const grid = pinGrid(references, { x: 0, y: 0 });
  const dx = left - grid[0].x;
  const dy = top - grid[0].y;
  const pins = grid.map((pin) => ({ ...pin, x: Math.round(pin.x + dx), y: Math.round(pin.y + dy) }));
  return { ...space, board: { ...board, pins: [...board.pins, ...pins] } };
}

function decode(rows: Row[]): AppState {
  const refs: Record<string, Reference> = {};
  const spaces: Space[] = [];
  const collections = new Map<string, LegacyCollection>();
  const loose = new Map<string, Set<string>>();
  const owner = new Map<string, string>();
  const meta = new Map<string, unknown>();

  const remember = (spaceId: string, ids: string[]) => {
    const saved = loose.get(spaceId) ?? new Set<string>();
    for (const id of ids) saved.add(id);
    loose.set(spaceId, saved);
  };

  for (const [kind, scope, id, data] of rows) {
    const value = JSON.parse(data);

    switch (kind) {
      case "ref":
        refs[id] = value;
        break;
      case "space": {
        const { id, name, board, refIds } = value as SavedSpace;
        spaces.push({ id, name, board: board ?? newSpace(id).board });
        if (refIds?.length) remember(id, refIds);
        break;
      }
      case "collection":
        collections.set(id, value);
        break;
      case "node": {
        const node: LegacyNode = value;
        if (node.kind === "ref") remember(scope, [node.refId]);
        else owner.set(node.collectionId, scope);
        break;
      }
      case "meta":
        meta.set(id, value);
        break;
    }
  }

  const session = meta.get("session") as LegacySession | undefined;
  if (!spaces.length && (collections.size || loose.size || session?.approved?.length))
    spaces.push(newSpace("inicio", "My project"));
  const hasSpace = (id: unknown) => spaces.some((space) => space.id === id);
  const collectionSpace = (id?: string) => {
    if (!id) return undefined;
    const destination = collections.get(id)?.spaceId;
    return hasSpace(destination) ? destination : owner.get(id);
  };

  const legacy = meta.get("view") as LegacyView | undefined;
  const previous = legacy?.kind === "collection" ? collectionSpace(legacy.id) : legacy?.id;
  const selected = meta.get("active-space") ?? previous;
  const spaceId = typeof selected === "string" && hasSpace(selected) ? selected : (spaces[0]?.id ?? "");

  for (const [id, collection] of collections) {
    const destination = collectionSpace(id);
    remember(destination && hasSpace(destination) ? destination : spaceId, collection.refIds);
  }

  if (session?.approved?.length) {
    const target = session.target?.spaceId ?? collectionSpace(session.target?.collectionId);
    for (const ref of session.approved) refs[ref.id] ??= ref;
    remember(
      target && hasSpace(target) ? target : spaceId,
      session.approved.map((ref) => ref.id),
    );
  }

  const restored = spaces.map((space) => {
    const pinned = new Set(space.board.pins.map((pin) => pin.refId));
    const recovered = [...(loose.get(space.id) ?? [])].flatMap((id) => (pinned.has(id) ? [] : (refs[id] ?? [])));
    const placed = placeRecovered(space, recovered);

    const { links } = placed.board;
    if (!links?.some((link) => !link.fromSide || !link.toSide)) return placed;
    const { byId } = boardItems(placed.board, refs);
    return {
      ...placed,
      board: {
        ...placed.board,
        links: links.map((link) => {
          const from = byId.get(link.from);
          const to = byId.get(link.to);
          return from && to ? anchorLink(link, from, to) : link;
        }),
      },
    };
  });
  const history = meta.get("recent-spaces");
  const recent = Array.isArray(history) ? [...new Set(history.filter(hasSpace))] : [];
  return {
    spaceId,
    recent: recent.length || !spaceId ? recent : [spaceId],
    library: dropOrphans({ refs, spaces: restored }),
  };
}

const json = new WeakMap<object, string>();

function serialize(record: object) {
  const previous = json.get(record);
  if (previous !== undefined) return previous;
  const text = JSON.stringify(record);
  json.set(record, text);
  return text;
}

function encode({ library, spaceId, recent }: AppState): Row[] {
  return [
    ...Object.entries(library.refs).map(([id, ref]): Row => ["ref", "", id, serialize(ref)]),
    ...library.spaces.map((space): Row => ["space", "", space.id, serialize(space)]),
    ["meta", "", "active-space", JSON.stringify(spaceId)],
    [
      "meta",
      "",
      "recent-spaces",
      JSON.stringify(recent.filter((id) => library.spaces.some((space) => space.id === id))),
    ],
  ];
}

const rowKey = ([kind, scope, id]: Key) => JSON.stringify([kind, scope, id]);
const keyOf = ([kind, scope, id]: Row): Key => [kind, scope, id];
let saved = new Map<string, Row>();
let pending = Promise.resolve();

export async function openStore(): Promise<AppState> {
  if (!isTauri()) return initialState;
  const rows = await loadRows();
  saved = new Map(rows.map((row) => [rowKey(keyOf(row)), row]));
  return decode(rows);
}

export function persist(state: AppState): Promise<void> {
  if (!isTauri()) return Promise.resolve();
  const next = new Map(encode(state).map((row) => [rowKey(keyOf(row)), row]));

  const write = pending.then(async () => {
    const upsert = [...next].flatMap(([key, row]) => (saved.get(key)?.[3] === row[3] ? [] : [row]));
    const remove = [...saved].flatMap(([key, row]) => (next.has(key) ? [] : [keyOf(row)]));
    if (upsert.length || remove.length) await writeRows(upsert, remove);
    saved = next;
  });
  pending = write.catch(() => {});
  return write;
}
