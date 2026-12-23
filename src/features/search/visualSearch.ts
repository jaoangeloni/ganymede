import { fetchSameEnergy, isTauri, loadPreview } from "../../lib/api";
import { srcOf } from "../../lib/images";
import type { Reference } from "../../types";
import type { LoadPage } from "./useReferenceSearch";

type SameImage = {
  id: string;
  sha1: string;
  prefix?: string;
  width: number;
  height: number;
  metadata?: { title?: string; caption?: string; post_url?: string; original_url?: string; nsfw?: boolean };
};

const SAME_API = "https://imageapi.same.energy";
const IMAGE_ID = /^[a-z0-9]{1,64}$/i;
const PAGE_COUNTS = [100, 300, 900];

const https = (url: string | undefined) => (typeof url === "string" && url.startsWith("https://") ? url : "");

function samePayload<T>(body: string): T {
  for (const line of body.trim().split("\n").reverse()) {
    const event = JSON.parse(line);
    if (event.kind === "success") return event.payload;
  }
  throw new Error("Same Energy did not finish the search");
}

export async function uploadToSameEnergy(photo: Blob, signal: AbortSignal): Promise<string> {
  const { id } = samePayload<{ id: string }>(await fetchSameEnergy(photo, signal));
  if (!IMAGE_ID.test(id)) throw new Error("Invalid Same Energy image ID");
  return id;
}

export const searchSameEnergy =
  (id: string, page = 0): LoadPage =>
  async (signal) => {
    const count = PAGE_COUNTS[page];
    const { images } = samePayload<{ images: SameImage[] }>(await fetchSameEnergy({ id, count }, signal));

    const refs = images.flatMap((item): Reference[] => {
      const { metadata, sha1, prefix, width, height } = item;
      if (item.id === id || !IMAGE_ID.test(item.id) || metadata?.nsfw) return [];

      const thumbPath = prefix === "s6" ? prefix : `thumbnails/blobs/${prefix}`;
      const thumbUrl =
        prefix && /^[a-z0-9]{1,12}$/i.test(prefix) && /^[a-f0-9]{40}$/i.test(sha1)
          ? `https://blobcdn.same.energy/${thumbPath}/${sha1.slice(0, 2)}/${sha1.slice(2, 4)}/${sha1}`
          : `${SAME_API}/thumbnail?id=${item.id}`;
      const hasSize = width > 0 && height > 0;

      return [
        {
          id: `same-energy:${item.id}`,
          source: "url",
          imageUrl: `${SAME_API}/image?id=${item.id}`,
          thumbUrl,
          sourceUrl: https(metadata?.post_url) || https(metadata?.original_url),
          title: metadata?.title?.trim() || metadata?.caption?.trim() || undefined,
          width: hasSize ? width : 0,
          height: hasSize ? height : 0,
        },
      ];
    });
    return { refs, next: page + 1 < PAGE_COUNTS.length ? searchSameEnergy(id, page + 1) : null };
  };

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
