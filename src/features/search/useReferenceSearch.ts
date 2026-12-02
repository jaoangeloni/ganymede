import { useEffect, useMemo, useRef, useState } from "react";
import { hasImageSize } from "../../lib/library";
import type { Reference } from "../../types";
import { searchBing } from "./bing";
import { visualPages, visualProviders, visualQuery } from "./visualSearch";

export interface Search {
  query: string;
  pages: Reference[][];
  next: number | null;
  status: "loading" | "ready" | "error";
  image?: Reference;
  imageUnavailable?: boolean;
  partial?: boolean;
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

  async function run(query: string, page = 0, pages: Reference[][] = []) {
    visualRequest.current?.abort();
    if (!page) setSizes(new Map());
    const pending: Search = { query, pages, next: page, status: "loading" };
    show(pending);
    try {
      const seen = new Set(pages.flatMap((refs) => refs.map((ref) => ref.id)));
      const refs = (await searchBing(query, page)).filter((ref) => {
        if (seen.has(ref.id)) return false;
        seen.add(ref.id);
        return true;
      });
      if (latest.current === pending) {
        show({
          query,
          status: "ready",
          pages: refs.length ? [...pages, refs] : pages,
          next: refs.length ? page + 1 : null,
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
    setSizes(new Map());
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
    if (signal.aborted) return;

    const batches: Reference[][] = [];
    const seen = new Set([image.id, image.thumbUrl, image.imageUrl]);
    let remaining = visualProviders.length;
    let failures = 0;
    await Promise.all(
      visualProviders.map(async (provider) => {
        try {
          const results = await provider(photo, signal);
          const unique = results.filter((result) => {
            const keys = [result.id, result.thumbUrl, result.imageUrl];
            if (keys.some((key) => seen.has(key))) return false;
            keys.forEach((key) => seen.add(key));
            return true;
          });
          if (unique.length) batches.push(unique);
        } catch {
          failures++;
        }
        remaining--;
        if (!signal.aborted)
          show({
            ...pending,
            pages: visualPages(batches, remaining > 0),
            status: remaining ? "loading" : failures === visualProviders.length ? "error" : "ready",
            partial: failures > 0 && failures < visualProviders.length,
          });
      }),
    );
  }

  function loadMore() {
    const current = latest.current;
    if (current?.image && current.status === "error") {
      void runSimilar(current.image);
      return;
    }
    if (current && current.next !== null && current.status !== "loading") {
      void run(current.query, current.next, current.pages);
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
