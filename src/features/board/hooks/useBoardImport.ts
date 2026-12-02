import { useEffect, useEffectEvent, useRef, useState } from "react";
import { isTauri, onNativeDrop } from "../../../lib/api";
import { importNativeDrop, pasteNativeImage, pickImages, type ImageImport } from "../../../lib/images";
import { isEditable } from "../../../lib/platform";
import type { Point, Reference } from "../../../types";

interface Options {
  inactive: boolean;
  centerOfView(): Point;
  add(refs: Reference[], at: Point): void;
  readImages(data: DataTransfer): Promise<ImageImport> | null;
  nativeDropAt(position: Point): Point | null;
  onError(count: number): void;
}

export function useBoardImport({ inactive, centerOfView, add, readImages, nativeDropAt, onError }: Options) {
  const [pending, setPending] = useState(0);
  const middlePaste = useRef(false);

  function place(request: Promise<ImageImport>, at: Point) {
    setPending((count) => count + 1);
    void request
      .then(
        ({ refs, failed }) => {
          if (refs.length) add(refs, at);
          if (failed) onError(failed);
        },
        () => onError(1),
      )
      .finally(() => setPending((count) => count - 1));
  }

  const onPaste = useEffectEvent((event: ClipboardEvent) => {
    if (inactive || event.defaultPrevented || isEditable(event.target)) return;
    if (event.isTrusted && middlePaste.current) {
      event.preventDefault();
      return;
    }
    const request =
      (event.clipboardData && readImages(event.clipboardData)) ??
      (isTauri() && event.isTrusted ? pasteNativeImage() : null);
    if (!request) return;
    event.preventDefault();
    place(request, centerOfView());
  });

  useEffect(() => {
    const paste = (event: ClipboardEvent) => onPaste(event);
    const press = (event: PointerEvent) => {
      middlePaste.current = event.button === 1;
    };
    const key = () => {
      middlePaste.current = false;
    };
    window.addEventListener("paste", paste);
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("paste", paste);
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("keydown", key, true);
    };
  }, []);

  const onDrop = useEffectEvent((paths: string[], position: Point) => {
    if (inactive || !paths.length) return;
    const at = nativeDropAt(position);
    if (at) place(importNativeDrop(paths), at);
  });

  useEffect(() => {
    if (!isTauri()) return;
    const unsubscribe = onNativeDrop((paths, position) => onDrop(paths, position));
    return () => void unsubscribe.then((stop) => stop()).catch(console.error);
  }, []);

  return {
    importing: pending > 0,
    fromDrop: (data: DataTransfer, at: Point) => {
      const request = readImages(data);
      if (request) place(request, at);
    },
    fromFiles: () => place(pickImages(), centerOfView()),
  };
}
