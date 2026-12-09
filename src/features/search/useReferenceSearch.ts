import { useEffect, useMemo, useRef, useState } from "react";
import { hasImageSize } from "../../lib/library";
import type { Reference } from "../../types";
import { searchBing } from "./bing";
import { sameEnergyCounts, searchSameEnergy, uploadToSameEnergy, visualQuery } from "./visualSearch";

export interface Search {
  query: string;
  pages: Reference[][];
  next: number | null;
  status: "loading" | "ready" | "error";
  image?: Reference;
  cursor?: string;
  imageUnavailable?: boolean;
}

const PAGE_SIZE = 35;
const pagesOf = (refs: Reference[]) =>
  Array.from({ length: Math.ceil(refs.length / PAGE_SIZE) }, (_, page) =>
    refs.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
  );

const keysOf = (ref: Reference) => [ref.id, ref.thumbUrl, ref.imageUrl];

function unseen(seen: Set<string>) {
  return (ref: Reference) => {
    const keys = keysOf(ref);
    if (keys.some((key) => seen.has(key))) return false;
    keys.forEach((key) => seen.add(key));
    return true;
  };
}

export function useReferenceSearch() {
  const [search, setSearch] = useState<Search | null>(null);
  const [sizes, setSizes] = useState(new Map<string, Pick<Reference, "width" | "height">>());
  const latest = useRef<Search | null>(null);
  const visualRequest = useRef<AbortController>(null);
  useEffect(() => () => visualRequest.current?.abort(), []);
  const show = (result: Search | null) => {
    latest.current = result;
    setSearch(result);
  };

  async function run(query: string, page = 0, pages: Reference[][] = [], similar?: Pick<Search, "image" | "cursor">) {
    visualRequest.current?.abort();
    const request = new AbortController();
    visualRequest.current = request;
    if (!page) setSizes(new Map());
    const pending: Search = { query, ...similar, pages, next: page, status: "loading" };
    show(pending);
    try {
      const seen = new Set([similar?.image, ...pages.flat()].flatMap((ref) => (ref ? keysOf(ref) : [])));
      const refs = similar?.cursor
        ? await searchSameEnergy(similar.cursor, page, request.signal)
        : await searchBing(query, page);
      const fresh = refs.filter(unseen(seen));
      const last = similar ? sameEnergyCounts.length - 1 : Infinity;
      if (latest.current === pending) {
        show({
          ...pending,
          status: "ready",
          pages: [...pages, ...pagesOf(fresh)],
          next: fresh.length && page < last ? page + 1 : null,
        });
      }
    } catch {
      if (latest.current === pending) show({ ...pending, status: "error" });
    }
  }

  async function runSimilar(image: Reference) {
    if (latest.current?.image?.id === image.id && latest.current.status === "loading") return;
    visualRequest.current?.abort();
    const request = new AbortController();
    visualRequest.current = request;
    const { signal } = request;
    const pending: Search = { query: "Similar images", image, pages: [], next: null, status: "loading" };
    show(pending);

    let photo: Blob;
    try {
      photo = await visualQuery(image, signal);
    } catch {
      if (!signal.aborted) show({ ...pending, status: "error", imageUnavailable: true });
      return;
    }
    let cursor: string;
    try {
      cursor = await uploadToSameEnergy(photo, signal);
    } catch {
      if (!signal.aborted) show({ ...pending, status: "error" });
      return;
    }
    if (!signal.aborted) await run(pending.query, 0, [], { image, cursor });
  }

  function loadMore() {
    const current = latest.current;
    if (!current || current.status === "loading") return;
    if (current.image && !current.cursor) {
      if (current.status === "error") void runSimilar(current.image);
      return;
    }
    if (current.next !== null) {
      const { image, cursor } = current;
      void run(current.query, current.next, current.pages, image && { image, cursor });
    }
  }

  function clear() {
    visualRequest.current?.abort();
    setSizes(new Map());
    show(null);
  }

  function measure(id: string, width: number, height: number) {
    const size = { width, height };
    if (!hasImageSize(size)) return;
    setSizes((current) => (current.has(id) ? current : new Map(current).set(id, size)));
  }

  const measured = useMemo(
    () =>
      !search || !sizes.size
        ? search
        : {
            ...search,
            pages: search.pages.map((page) =>
              page.map((ref) => {
                const size = sizes.get(ref.id);
                return size && !hasImageSize(ref) ? { ...ref, ...size } : ref;
              }),
            ),
          },
    [search, sizes],
  );

  return { search: measured, measure, run, runSimilar, loadMore, clear };
}
