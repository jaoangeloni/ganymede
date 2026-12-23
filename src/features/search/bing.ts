import type { Reference } from "../../types";
import { fetchBing } from "../../lib/api";
import type { LoadPage } from "./useReferenceSearch";

interface BingMeta {
  murl?: string;
  bmurl?: string;
  purl?: string;
  turl?: string;
  t?: string;
  desc?: string;
}

const ENTITIES: Record<string, string> = { quot: '"', amp: "&", apos: "'", lt: "<", gt: ">" };
const RESULT_LINK = /<a\b(?:[^>"]|"[^"]*")*?\bclass="iusc"(?:[^>"]|"[^"]*")*>/g;
const NEXT_PAGE = /\bdata-nextUrl="(\/images\/async\?[^"]+)"/;

const decodeEntities = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|quot|amp|apos|lt|gt);/gi, (entity, name: string) => {
    if (name[0] !== "#") return ENTITIES[name.toLowerCase()] ?? entity;
    return String.fromCodePoint(name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1)));
  });

const clean = (text?: string) => text?.replace(/[\uE000\uE001]/g, "").trim() || undefined;

function fromBing(meta: BingMeta, width: number, height: number): Reference | null {
  const { murl, purl, turl } = meta;
  if (!murl || !purl || !/^https?:\/\//.test(purl) || !turl?.startsWith("https://")) return null;

  const title = clean(meta.t);
  const description = clean(meta.desc);
  const animation = meta.bmurl?.startsWith("https://") ? meta.bmurl : undefined;
  return {
    id: `bing:${murl}`,
    source: "bing",
    imageUrl: animation ?? (murl.startsWith("https://") ? murl : turl),
    thumbUrl: turl,
    sourceUrl: purl,
    width,
    height,
    title,
    alt: description !== title ? description : undefined,
    animated: !!animation,
  };
}

function parseBing(html: string): Reference[] {
  const refs: Reference[] = [];
  for (const [tag] of html.matchAll(RESULT_LINK)) {
    const meta = tag.match(/\sm="([^"]*)"/)?.[1];
    if (!meta) continue;
    try {
      const width = Number(tag.match(/[?&;]expw=(\d+)/)?.[1] ?? 0);
      const height = Number(tag.match(/[?&;]exph=(\d+)/)?.[1] ?? 0);
      const ref = fromBing(JSON.parse(decodeEntities(meta)), width, height);
      if (ref) refs.push(ref);
    } catch {}
  }
  return refs;
}

const pageAt =
  (path: string): LoadPage =>
  async () => {
    const html = await fetchBing(`https://www.bing.com${path}`);
    const next = html.match(NEXT_PAGE)?.[1];
    return { refs: parseBing(html), next: next ? pageAt(decodeEntities(next)) : null };
  };

export const searchBing = (query: string) =>
  pageAt(`/images/async?${new URLSearchParams({ q: query, first: "0", count: "35", mmasync: "1" })}`);
