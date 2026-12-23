import { useEffect, useMemo, useRef, useState } from "react";
import { hasImageSize } from "../../lib/library";
import type { Reference } from "../../types";
import { searchBing } from "./bing";
import { unseenIn } from "./twins";
import { searchSameEnergy, uploadToSameEnergy, visualQuery } from "./visualSearch";

export type Page = { refs: Reference[]; next: LoadPage | null };
export type LoadPage = (signal: AbortSignal) => Promise<Page>;

export interface Search {
  query: string;
  refs: Reference[];
  next: LoadPage | null;
  status: "loading" | "ready" | "error";
  image?: Reference;
  imageUnavailable?: boolean;
}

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

  async function load({ query, refs, image }: Pick<Search, "query" | "refs" | "image">, next: LoadPage) {
    const signal = startRequest();
    if (!refs.length) setSizes(new Map());
    const pending: Search = { query, refs, image, next, status: "loading" };
    show(pending);

    try {
      const page = await unseenIn(await next(signal), refs, image);
      if (latest.current !== pending) return;
      show({ ...pending, status: "ready", refs: [...refs, ...page.refs], next: page.next });
    } catch {
      if (latest.current === pending) show({ ...pending, status: "error" });
    }
  }

  async function runSimilar(image: Reference) {
    if (latest.current?.image?.id === image.id && latest.current.status === "loading") return;
    const signal = startRequest();
    const pending: Search = { query: "Similar images", image, refs: [], next: null, status: "loading" };
    show(pending);

    let photo: Blob;
    try {
      photo = await visualQuery(image, signal);
    } catch {
      if (!signal.aborted) show({ ...pending, status: "error", imageUnavailable: true });
      return;
    }

    try {
      const id = await uploadToSameEnergy(photo, signal);
      if (!signal.aborted) await load(pending, searchSameEnergy(id));
    } catch {
      if (!signal.aborted) show({ ...pending, status: "error" });
    }
  }

  function loadMore() {
    const current = latest.current;
    if (!current || current.status === "loading") return;
    if (current.next) void load(current, current.next);
    else if (current.image && current.status === "error") void runSimilar(current.image);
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
            refs: search.refs.map((ref) => {
              const size = sizes.get(ref.id);
              return size && !hasImageSize(ref) ? { ...ref, ...size } : ref;
            }),
          },
    [search, sizes],
  );

  return {
    search: measured,
    measure,
    run: (query: string) => load({ query, refs: [] }, searchBing(query)),
    runSimilar,
    loadMore,
    clear,
  };
}
