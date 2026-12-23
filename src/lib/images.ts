import type { Reference } from "../types";
import { newId } from "./library";
import { downloadImage, isTauri, mediaUrl, readDroppedImage, readImageClipboard, saveOriginal } from "./api";
import { draggedIds } from "./drag";

const MAX_BYTES = 64 * 1024 * 1024;

export interface ImageImport {
  refs: Reference[];
  failed: number;
}

export function srcOf(url: string): string {
  if (!url.startsWith("local:")) return url;
  const [, id, variant] = url.match(/^(local:[^:]+)(?::(thumb|small))?$/) ?? [];
  return id ? mediaUrl(variant === "thumb" ? "preview" : variant === "small" ? "thumb" : "original", id) : url;
}

const WEBP_FLAGS = 20;
const WEBP_ANIMATED = 2;

function formatOf(bytes: ArrayBuffer) {
  const head = new Uint8Array(bytes, 0, Math.min(WEBP_FLAGS + 1, bytes.byteLength));
  const text = String.fromCharCode(...head);
  const gif = text.startsWith("GIF8");
  const webp = text.startsWith("RIFF") && text.startsWith("WEBP", 8);
  return {
    stored: gif || webp || text.startsWith("\xff\xd8\xff") || text.startsWith("\x89PNG"),
    animated: gif || (webp && text.startsWith("VP8X", 12) && (head[WEBP_FLAGS] & WEBP_ANIMATED) > 0),
  };
}

async function importBlob(blob: Blob, title?: string, sourceUrl = ""): Promise<Reference> {
  if (!blob.size || blob.size > MAX_BYTES) throw new Error("Invalid image size");
  const desktop = isTauri();
  const bitmap = await createImageBitmap(blob);
  const id = `local:${newId()}`;
  const { width, height } = bitmap;
  let bytes = await blob.arrayBuffer();
  const { stored, animated } = formatOf(bytes);

  try {
    if (desktop) {
      if (!stored) {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Could not convert the image");
        context.drawImage(bitmap, 0, 0);
        const png = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (image) => (image ? resolve(image) : reject(new Error("Could not convert the image"))),
            "image/png",
          ),
        );
        bytes = await png.arrayBuffer();
      }
      await saveOriginal(id, bytes);
    }
  } finally {
    bitmap.close();
  }

  const url = desktop ? id : URL.createObjectURL(blob);
  return {
    id,
    source: "local",
    imageUrl: url,
    thumbUrl: desktop ? `${id}:thumb` : url,
    sourceUrl,
    width,
    height,
    title,
    animated,
  };
}

const withoutExtension = (name: string) => name.replace(/\.[^./]+$/, "");

function linkTitle(url: string): string {
  const { pathname, hostname } = new URL(url);
  const name = pathname.split("/").pop() || hostname;
  try {
    return withoutExtension(decodeURIComponent(name));
  } catch {
    return name;
  }
}

async function importLink(url: string): Promise<Reference> {
  if (url.slice(0, 5).toLowerCase() === "data:") {
    const [, type, bytes] = /^data:(image\/[\w.+-]+);base64,([\s\S]+)$/i.exec(url) ?? [];
    if (!bytes || bytes.length > (MAX_BYTES * 4) / 3 + 4) throw new Error("Invalid embedded image");
    return importBlob(new Blob([Uint8Array.from(atob(bytes), (char) => char.charCodeAt(0))], { type }));
  }

  const title = linkTitle(url);
  if (isTauri()) return importBlob(new Blob([await downloadImage(url)]), title, url);

  try {
    const response = await fetch(url, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error("Image download failed");
    return await importBlob(await response.blob(), title, url);
  } catch {
    const image = new Image();
    image.referrerPolicy = "no-referrer";
    image.src = url;
    await image.decode();

    return {
      id: `url:${url}`,
      source: "url",
      imageUrl: url,
      thumbUrl: url,
      sourceUrl: url,
      width: image.naturalWidth,
      height: image.naturalHeight,
      title,
    };
  }
}

function linkUrls(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .flatMap((part) => {
      if (/^data:image\/[\w.+-]+;base64,/i.test(part)) return [part];
      if (!/^https:\/\//i.test(part)) return [];
      try {
        const url = new URL(part);
        return url.username || url.password ? [] : [url.href];
      } catch {
        return [];
      }
    });
}

function readLinks(data: DataTransfer): string[] {
  const html = data.getData("text/html");
  if (html) {
    const template = document.createElement("template");
    template.innerHTML = html;
    const images = [...template.content.querySelectorAll("img[src]")].flatMap((img) =>
      linkUrls(img.getAttribute("src") ?? ""),
    );
    if (images.length) return [...new Set(images)];
  }
  for (const type of ["text/uri-list", "text/x-moz-url", "text/plain"]) {
    const text = data.getData(type);
    const urls = linkUrls(type === "text/uri-list" ? text.replace(/^\s*#.*$/gm, "") : text);
    if (urls.length) return [...new Set(urls)];
  }
  return [];
}

async function importAll<T>(items: T[], read: (item: T) => Promise<Reference>): Promise<ImageImport> {
  const refs: Reference[] = [];
  let failed = 0;
  for (const item of items) {
    try {
      refs.push(await read(item));
    } catch {
      failed++;
    }
  }
  return { refs, failed };
}

export async function pasteNativeImage(): Promise<ImageImport> {
  const contents = await readImageClipboard();
  if (contents instanceof ArrayBuffer) {
    return importAll([new Blob([contents], { type: "image/png" })], (blob) => importBlob(blob, "Pasted image"));
  }
  return importAll([...new Set(linkUrls(contents ?? ""))], importLink);
}

export function importNativeDrop(paths: string[]): Promise<ImageImport> {
  return importAll([...new Set(paths)], async (path) => {
    const url = linkUrls(path)[0];
    if (url) return importLink(url);
    const title = withoutExtension(path.split(/[\\/]/).pop() ?? "");
    return importBlob(new Blob([await readDroppedImage(path)]), title);
  });
}

export function transferredImages(data: DataTransfer, reference: (id: string) => Reference | undefined) {
  const refs = draggedIds(data).flatMap((id) => reference(id) ?? []);
  if (refs.length) return Promise.resolve({ refs, failed: 0 });
  const files = data.files.length ? [...data.files] : [...data.items].flatMap((item) => item.getAsFile() ?? []);
  const urls = readLinks(data);
  if (!files.length) return urls.length ? importAll(urls, importLink) : null;
  const source = files.length === 1 && urls.length === 1 && urls[0].startsWith("https://") ? urls[0] : undefined;
  return importAll(files, (file) => importBlob(file, withoutExtension(file.name), source)).then((result) =>
    !result.refs.length && urls.length ? importAll(urls, importLink) : result,
  );
}

export function pickImages(): Promise<ImageImport> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = true;
    input.oncancel = () => resolve({ refs: [], failed: 0 });
    input.onchange = () =>
      void importAll([...(input.files ?? [])], (file) => importBlob(file, withoutExtension(file.name))).then(
        resolve,
        reject,
      );
    input.click();
  });
}
