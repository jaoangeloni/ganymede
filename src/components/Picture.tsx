import { useState } from "react";
import { mediaUrl } from "../lib/api";
import { srcOf } from "../lib/images";
import type { Reference } from "../types";
import { ImagePlaceholder } from "./ImagePlaceholder";

const SWIFT_LOAD_MS = 200;
const TINY = 128;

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
  const [shown, setShown] = useState<{ url: string; late: boolean }>();
  const [thumbSide, setThumbSide] = useState(Infinity);

  const original = srcOf(reference.imageUrl);
  const thumb = srcOf(reference.thumbUrl);
  const small = mediaUrl("thumb", reference.id);
  const tiny = resolution !== "original" && resolution > 0 && resolution <= TINY;
  const sharp = shown && (reference.animated || resolution === "original" || resolution > thumbSide);
  const enough = !resolution && shown?.url !== original ? shown?.url : undefined;
  const ranked = sharp ? [original, thumb, small] : tiny ? [small, thumb, original] : [thumb, original, small];
  const wanted = [enough, ...ranked].find((url) => url && !failed.includes(url));
  const layers = [...new Set([shown?.url, wanted])].flatMap((url) => url ?? []);
  const seeThrough = reference.source === "local" || reference.animated;

  return (
    <>
      {!shown && <ImagePlaceholder unavailable={!wanted} alt={alt} />}
      {shown && seeThrough && <span aria-hidden className="absolute inset-px bg-white/80" />}
      {layers.map((url, index) => (
        <img
          key={url}
          src={url}
          alt={index ? "" : alt}
          loading={shown ? "eager" : loading}
          draggable={false}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={({ currentTarget }) => {
            const { naturalWidth, naturalHeight } = currentTarget;
            const show = () => setShown({ url, late: !shown && performance.now() - mounted > SWIFT_LOAD_MS });
            if (url === thumb) setThumbSide(Math.max(naturalWidth, naturalHeight));
            void currentTarget.decode().then(show, show);
            onSize?.(naturalWidth, naturalHeight);
          }}
          onError={() => setFailed((current) => [...current, url])}
          onAnimationEnd={() => setShown({ url, late: false })}
          className={`absolute inset-0 size-full ${fit === "cover" ? "object-cover" : "object-contain"} ${url !== shown?.url ? "opacity-0" : shown.late && !tiny ? "animate-develop" : ""}`}
        />
      ))}
    </>
  );
}
