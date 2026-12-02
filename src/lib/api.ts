import { convertFileSrc, invoke, isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { openUrl } from "@tauri-apps/plugin-opener";
import type { Point } from "../types";

export { isTauri };
export type ResizeDirection = Parameters<ReturnType<typeof getCurrentWindow>["startResizeDragging"]>[0];

export const minimizeWindow = () => getCurrentWindow().minimize();
export const maximizeWindow = () => getCurrentWindow().toggleMaximize();
export const closeWindow = () => getCurrentWindow().close();
export const resizeWindow = (direction: ResizeDirection) => getCurrentWindow().startResizeDragging(direction);

export type Row = [kind: string, scope: string, id: string, data: string];
export type Key = [kind: string, scope: string, id: string];
export const loadRows = () => invoke<Row[]>("store_load");

export const writeRows = (upsert: Row[], remove: Key[]) => invoke<void>("store_write", { upsert, remove });

export const saveOriginal = (id: string, bytes: ArrayBuffer) =>
  invoke<void>("store_original", new Uint8Array(bytes), { headers: { "x-id": id } });

export const loadPreview = (id: string) => invoke<ArrayBuffer>("store_preview", { id });

export const downloadImage = (url: string) => invoke<ArrayBuffer>("download_image", { url });
export const readImageClipboard = () => invoke<ArrayBuffer | string | null>("read_image_clipboard");
export const readDroppedImage = (path: string) => invoke<ArrayBuffer>("read_dropped_image", { path });

export const onNativeDrop = (receive: (paths: string[], position: Point) => void) =>
  getCurrentWindow().listen<{ paths: string[]; position: Point }>("tauri://drag-drop", ({ payload }) => {
    receive(payload.paths, payload.position);
  });

export const mediaUrl = (kind: "thumb" | "preview" | "original", id: string) =>
  isTauri() ? convertFileSrc(`${kind}/${id}`, "media") : "";

export async function fetchBing(url: string): Promise<string> {
  if (isTauri()) return invoke<string>("fetch_bing", { url });
  const response = await fetch(url.replace("https://www.bing.com", "/bing"));
  if (!response.ok) throw new Error(`www.bing.com answered ${response.status}`);
  return response.text();
}

type VisualOperation = "same-upload" | "same-search" | "semantic-art";

export async function fetchVisual(
  operation: VisualOperation,
  input: Blob | string,
  signal: AbortSignal,
): Promise<string> {
  if (isTauri()) {
    const bytes =
      typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(await input.arrayBuffer());
    signal.throwIfAborted();
    const result = await invoke<string>("fetch_visual", bytes, { headers: { "x-operation": operation } });
    signal.throwIfAborted();
    return result;
  }

  signal = AbortSignal.any([signal, AbortSignal.timeout(10_000)]);
  let response: Response;
  if (typeof input === "string") {
    response = await fetch(`/visual/same/search?${new URLSearchParams({ i: input, n: "20" })}`, { signal });
  } else if (operation === "same-upload") {
    response = await fetch(`/visual/same/upload?length=${input.size}`, { method: "PUT", body: input, signal });
  } else {
    const form = new FormData();
    form.set("image", input, "reference.jpg");
    response = await fetch("/visual/art/api/search/image/?limit=20", { method: "POST", body: form, signal });
  }
  if (!response.ok) throw new Error(`Visual search answered ${response.status}`);
  return response.text();
}

export function openExternal(url: string): void {
  if (!/^https?:\/\//i.test(url)) return;
  if (isTauri()) void openUrl(url).catch(console.error);
  else window.open(url, "_blank", "noopener");
}
