import { useState } from "react";
import { mediaUrl } from "../lib/api";
import { srcOf } from "../lib/images";
import type { Reference } from "../types";
import { ImagePlaceholder } from "./ImagePlaceholder";

const SWIFT_LOAD_MS = 200;

interface Props {
  reference: Reference;
  resolution?: number | "original";
  alt?: string;
  loading?: "lazy" | "eager";
  fit?: "cover" | "contain";
  onSize?(width: number, height: number): void;
}

export function Picture({ reference, resolution = 0, alt = "", loading, fit = "cover", onSize }: Props) {
  const [mounted] = useState(() => performance.now());
  const [failed, setFailed] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<{ url: string; longSide: number; late: boolean }>();
  const [fullSize, setFullSize] = useState<string>();

  const original = srcOf(reference.imageUrl);
  const cached = reference.source === "local" ? "" : mediaUrl("thumb", reference.id);
  const source = [srcOf(reference.thumbUrl), original, cached].find((url) => url && !failed.includes(url));
  const fail = (url: string) => setFailed((current) => [...current, url]);
  const className = fit === "cover" ? "object-cover" : "object-contain";
  const shown = loaded && loaded.url === source;
  const sharp =
    reference.animated || resolution === "original" || fullSize === original || (shown && resolution > loaded.longSide);
  const seeThrough = reference.source === "local" || reference.animated;
  const replaced = seeThrough && fullSize === original;

  return (
    <>
      {!shown && <ImagePlaceholder unavailable={!source} alt={alt} />}
      {shown && seeThrough && <span aria-hidden className="absolute inset-px bg-white/80" />}
      {source && (
        <img
          src={source}
          alt={alt}
          loading={loading}
          draggable={false}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={({ currentTarget }) => {
            setLoaded({
              url: source,
              longSide: Math.max(currentTarget.naturalWidth, currentTarget.naturalHeight),
              late: performance.now() - mounted > SWIFT_LOAD_MS,
            });
            onSize?.(currentTarget.naturalWidth, currentTarget.naturalHeight);
          }}
          onError={() => fail(source)}
          onAnimationEnd={() => setLoaded((current) => current && { ...current, late: false })}
          className={`relative size-full ${className} ${!shown || replaced ? "opacity-0" : loaded.late ? "animate-develop" : ""}`}
        />
      )}
      {sharp && original && original !== source && !failed.includes(original) && (
        <img
          src={original}
          loading={resolution === "original" ? "eager" : "lazy"}
          alt=""
          draggable={false}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={({ currentTarget }) => {
            const show = () => setFullSize(original);
            void currentTarget.decode().then(show, show);
          }}
          onError={() => fail(original)}
          className={`pointer-events-none absolute inset-0 size-full ${className} ${fullSize === original ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </>
  );
}
