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

export function useReferenceSearch() {
  const [search, setSearch] = useState<Search | null>(null);
  const [sizes, setSizes] = useState(new Map<string, Pick<Reference, "width" | "height">>());
  const latest = useRef<Search | null>(null);
  const activeRequest = useRef<AbortController>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  const show = (result: Search | null) => {
    latest.current = result;
    setSearch(result);
  };

  function startRequest() {
    activeRequest.current?.abort();
    activeRequest.current = new AbortController();
    return activeRequest.current.signal;
  }

  async function loadPage(
    { query, pages, image, cursor }: Pick<Search, "query" | "pages" | "image" | "cursor">,
    page: number,
  ) {
    const signal = startRequest();
    if (!page) setSizes(new Map());
    const pending: Search = { query, pages, image, cursor, next: page, status: "loading" };
    show(pending);

    try {
      const refs = cursor ? await searchSameEnergy(cursor, page, signal) : await searchBing(query, page);
      if (latest.current !== pending) return;

      const seen = new Set(pages.flat().flatMap(keysOf));
      if (image) for (const key of keysOf(image)) seen.add(key);
      const fresh = refs.filter((ref) => {
        const keys = keysOf(ref);
        if (keys.some((key) => seen.has(key))) return false;
        keys.forEach((key) => seen.add(key));
        return true;
      });
      const hasNext = fresh.length > 0 && (!image || page + 1 < sameEnergyCounts.length);
      show({ ...pending, status: "ready", pages: [...pages, ...pagesOf(fresh)], next: hasNext ? page + 1 : null });
    } catch {
      if (latest.current === pending) show({ ...pending, status: "error" });
    }
  }

  async function runSimilar(image: Reference) {
    if (latest.current?.image?.id === image.id && latest.current.status === "loading") return;
    const signal = startRequest();
    const pending: Search = { query: "Similar images", image, pages: [], next: null, status: "loading" };
    show(pending);

    let photo: Blob;
    try {
      photo = await visualQuery(image, signal);
    } catch {
      if (!signal.aborted) show({ ...pending, status: "error", imageUnavailable: true });
      return;
    }

    try {
      const cursor = await uploadToSameEnergy(photo, signal);
      if (!signal.aborted) await loadPage({ ...pending, cursor }, 0);
    } catch {
      if (!signal.aborted) show({ ...pending, status: "error" });
    }
  }

  function loadMore() {
    const current = latest.current;
    if (!current || current.status === "loading") return;
    if (current.image && !current.cursor) {
      if (current.status === "error") void runSimilar(current.image);
      return;
    }
    if (current.next !== null) void loadPage(current, current.next);
  }

  function clear() {
    activeRequest.current?.abort();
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

  return {
    search: measured,
    measure,
    run: (query: string) => loadPage({ query, pages: [] }, 0),
    runSimilar,
    loadMore,
    clear,
  };
}
