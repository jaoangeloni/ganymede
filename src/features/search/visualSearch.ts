import { fetchVisual, isTauri, loadPreview } from "../../lib/api";
import { srcOf } from "../../lib/images";
import type { Reference } from "../../types";

type SameImage = {
  id: string;
  sha1: string;
  prefix?: string;
  width: number;
  height: number;
  metadata?: { title?: string; caption?: string; post_url?: string; original_url?: string; nsfw?: boolean };
};

type Artwork = {
  find_similar_query: string;
  thumbnail_url: string;
  source_url: string;
  title?: string;
  artist?: string;
};

const sameApi = "https://imageapi.same.energy";
const https = (url: string | undefined) => (typeof url === "string" && url.startsWith("https://") ? url : "");

function samePayload<T>(body: string): T {
  for (const line of body.trim().split("\n").reverse()) {
    const event = JSON.parse(line);
    if (event.kind === "success") return event.payload;
  }
  throw new Error("Same Energy did not finish the search");
}

async function sameEnergy(photo: Blob, signal: AbortSignal): Promise<Reference[]> {
  const { id } = samePayload<{ id: string }>(await fetchVisual("same-upload", photo, signal));
  if (!/^[a-z0-9]{1,64}$/i.test(id)) throw new Error("Invalid Same Energy image ID");
  const { images } = samePayload<{ images: SameImage[] }>(await fetchVisual("same-search", id, signal));
  return images.flatMap((item): Reference[] => {
    const { metadata, sha1, prefix, width, height } = item;
    if (item.id === id || !/^[a-z0-9]{1,64}$/i.test(item.id) || metadata?.nsfw) return [];
    const thumbPath = prefix === "s6" ? prefix : `thumbnails/blobs/${prefix}`;
    const thumbUrl =
      prefix && /^[a-z0-9]{1,12}$/i.test(prefix) && /^[a-f0-9]{40}$/i.test(sha1)
        ? `https://blobcdn.same.energy/${thumbPath}/${sha1.slice(0, 2)}/${sha1.slice(2, 4)}/${sha1}`
        : `${sameApi}/thumbnail?id=${item.id}`;
    return [
      {
        id: `same-energy:${item.id}`,
        source: "url",
        imageUrl: `${sameApi}/image?id=${item.id}`,
        thumbUrl,
        sourceUrl: https(metadata?.post_url) || https(metadata?.original_url),
        title: metadata?.title?.trim() || metadata?.caption?.trim() || undefined,
        width: width > 0 && height > 0 ? width : 0,
        height: width > 0 && height > 0 ? height : 0,
      },
    ];
  });
}

async function semanticArt(photo: Blob, signal: AbortSignal): Promise<Reference[]> {
  const { results }: { results: Artwork[] } = JSON.parse(await fetchVisual("semantic-art", photo, signal));
  return results.flatMap((item): Reference[] => {
    const imageUrl = https(item.thumbnail_url);
    if (!imageUrl || !item.find_similar_query) return [];
    return [
      {
        id: `semantic-art:${item.find_similar_query}`,
        source: "url",
        imageUrl,
        thumbUrl: imageUrl,
        sourceUrl: https(item.source_url),
        width: 0,
        height: 0,
        title: item.title,
        author: item.artist,
      },
    ];
  });
}

export const visualProviders = [sameEnergy, semanticArt];

export function visualPages([first, ...rest]: Reference[][], pending: boolean): Reference[][] {
  if (!first) return [];
  if (!pending && !rest.length) return [first];
  const head = first.slice(0, 4);
  if (pending) return [head];
  const queues = [...rest, first.slice(head.length)];
  const tail = Array.from({ length: Math.max(...queues.map((batch) => batch.length)) }, (_, rank) =>
    queues.flatMap((batch) => batch[rank] ?? []),
  ).flat();
  return [head, tail];
}

export async function visualQuery(ref: Reference, signal: AbortSignal): Promise<Blob> {
  if (isTauri()) {
    const bytes = await loadPreview(ref.id);
    signal.throwIfAborted();
    return new Blob([bytes], { type: "image/jpeg" });
  }

  const urls = new Set([srcOf(ref.thumbUrl), srcOf(ref.imageUrl)]);
  for (const url of urls) {
    if (!url) continue;
    try {
      const response = await fetch(url, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
        credentials: "omit",
      });
      if (!response.ok) continue;
      const bitmap = await createImageBitmap(await response.blob());
      try {
        const scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) throw new Error("Couldn’t prepare image");
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        return await new Promise((resolve, reject) =>
          canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error("Couldn’t encode image"))),
            "image/jpeg",
            0.86,
          ),
        );
      } finally {
        bitmap.close();
      }
    } catch {
      signal.throwIfAborted();
    }
  }
  throw new Error("Couldn’t read image for search");
}
