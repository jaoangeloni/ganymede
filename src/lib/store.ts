import { initialState, newSpace, type AppState } from "../state";
import type { Reference, Space } from "../types";
import { isTauri, loadRows, writeRows, type Key, type Row } from "./api";
import { recoverLegacy, type SavedValue } from "./legacy";
import { dropOrphans } from "./library";

function decode(rows: Row[]): AppState {
  const saved = rows.map(([kind, scope, id, data]): SavedValue => ({ kind, scope, id, value: JSON.parse(data) }));
  const refs: Record<string, Reference> = {};
  const spaces: Space[] = [];
  const meta = new Map<string, unknown>();
  for (const { kind, id, value } of saved) {
    if (kind === "ref") refs[id] = value as Reference;
    if (kind === "meta") meta.set(id, value);
    if (kind === "space") {
      const { name, board = newSpace(id).board } = value as Space;
      spaces.push({ id, name, board });
    }
  }

  const library = recoverLegacy(saved, refs, spaces, meta.get("active-space"));
  const { spaceId } = library;
  const history = meta.get("recent-spaces");
  const known = new Set(library.spaces.map((space) => space.id));
  const recent = Array.isArray(history) ? [...new Set(history.filter((id) => known.has(id)))] : [];
  return {
    spaceId,
    recent: recent.length || !spaceId ? recent : [spaceId],
    library: dropOrphans({ refs, spaces: library.spaces }),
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
  const known = recent.filter((id) => library.spaces.some((space) => space.id === id));
  return [
    ...Object.entries(library.refs).map(([id, ref]): Row => ["ref", "", id, serialize(ref)]),
    ...library.spaces.map((space): Row => ["space", "", space.id, serialize(space)]),
    ["meta", "", "active-space", JSON.stringify(spaceId)],
    ["meta", "", "recent-spaces", JSON.stringify(known)],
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
