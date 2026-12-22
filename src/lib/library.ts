import type { Library, Reference } from "../types";

export const newId = () => crypto.randomUUID().slice(0, 8);

export const hasImageSize = ({ width, height }: Pick<Reference, "width" | "height">) =>
  Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0;

export function dropOrphans(library: Library): Library {
  const used = new Set(library.spaces.flatMap((space) => space.board.pins.map((pin) => pin.refId)));
  return { ...library, refs: Object.fromEntries(Object.entries(library.refs).filter(([id]) => used.has(id))) };
}

export function siteOf(ref: Reference): string {
  try {
    return new URL(ref.sourceUrl).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export const isFromWeb = (ref: Reference) => ref.source !== "local" || Boolean(ref.sourceUrl);

export const toggle = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];
