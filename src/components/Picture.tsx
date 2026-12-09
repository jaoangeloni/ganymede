import { useState } from "react";
import { mediaUrl } from "../lib/api";
import { srcOf } from "../lib/images";
import type { Reference } from "../types";
import { ImagePlaceholder } from "./ImagePlaceholder";

export const needsSharp = (reference: Reference, pixels: number) =>
  pixels > (reference.source === "bing" ? 474 : 640) * 1.2;

interface Props {
  reference: Reference;
  sharp?: boolean;
  alt?: string;
  loading?: "lazy" | "eager";
  fit?: "cover" | "contain";
  onSize?(width: number, height: number): void;
}

export function Picture({ reference, sharp = false, alt = "", loading, fit = "cover", onSize }: Props) {
  const [failed, setFailed] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<string[]>([]);

  const original = srcOf(reference.imageUrl);
  const cached = reference.source === "local" ? "" : mediaUrl("thumb", reference.id);
  const source = [srcOf(reference.thumbUrl), original, cached].find((url) => url && !failed.includes(url));
  const mark = (url: string) => setLoaded((current) => (current.includes(url) ? current : [...current, url]));
  const fail = (url: string) => setFailed((current) => [...current, url]);
  const className = fit === "cover" ? "object-cover" : "object-contain";
  const shown = source !== undefined && loaded.includes(source);

  return (
    <>
      {!shown && <ImagePlaceholder unavailable={!source} alt={alt} />}
      {source && (
        <img
          src={source}
          alt={alt}
          loading={loading}
          draggable={false}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={({ currentTarget }) => {
            mark(source);
            onSize?.(currentTarget.naturalWidth, currentTarget.naturalHeight);
          }}
          onError={() => fail(source)}
          className={`relative size-full transition-opacity duration-200 ${className} ${shown ? "opacity-100" : "opacity-0"}`}
        />
      )}
      {sharp && original && original !== source && !failed.includes(original) && (
        <img
          src={original}
          alt=""
          draggable={false}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => mark(original)}
          onError={() => fail(original)}
          className={`pointer-events-none absolute inset-0 size-full ${className} transition-opacity duration-300 ${loaded.includes(original) ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </>
  );
}
