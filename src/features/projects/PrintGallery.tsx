import { useId, useMemo, useRef } from "react";
import { IconButton } from "../../components/IconButton";
import { Picture } from "../../components/Picture";
import type { Reference, Space } from "../../types";
import { GALLERY_ZOOM, galleryPrints, type GalleryPrint } from "./gallery";
import { usePrintGallery } from "./usePrintGallery";

export function PrintGallery({
  spaces,
  refs,
  onOpen,
}: {
  spaces: Space[];
  refs: Record<string, Reference>;
  onOpen(id: string): void;
}) {
  const prints = useMemo(() => galleryPrints(spaces, refs), [spaces, refs]);
  return prints.length > 0 && <GalleryViewport prints={prints} onOpen={onOpen} />;
}

function GalleryViewport({ prints, onOpen }: { prints: GalleryPrint[]; onOpen(id: string): void }) {
  const surface = useRef<HTMLDivElement>(null);
  const helpId = useId();
  const { tiles, attach, zoom, moving, commands } = usePrintGallery(surface, prints);

  return (
    <section aria-label="Prints from your projects" className="mb-8 shrink-0">
      <div className="relative">
        <div
          ref={surface}
          role="group"
          aria-label="Explore saved images"
          aria-describedby={helpId}
          tabIndex={0}
          className="print-gallery relative isolate cursor-grab touch-none overflow-hidden rounded-xl border border-line"
        >
          {tiles.map(({ key, print: { reference, project } }) => (
            <button
              key={key}
              ref={(element) => attach(key, element)}
              type="button"
              tabIndex={-1}
              aria-label={`Open ${project.name}${reference.title ? ` · ${reference.title}` : ""}`}
              onClick={() => onOpen(project.id)}
              className="print-gallery-tile pin-paper absolute top-0 left-0 grid overflow-hidden rounded-md p-1 hover:ring-1 hover:ring-primary-ink"
            >
              <span className="print-image pointer-events-none size-full min-h-0">
                <Picture reference={reference} loading="lazy" />
              </span>
            </button>
          ))}
        </div>
        <div
          role="group"
          aria-label="Gallery controls"
          className="workspace-toolbar absolute right-2 bottom-2 z-10 flex items-center gap-0.5 rounded-lg p-1"
        >
          <IconButton
            icon="minus"
            label="Zoom out"
            disabled={zoom <= GALLERY_ZOOM.min}
            onClick={() => commands.current?.zoomBy(1 / 1.2)}
            size={12}
            className="size-7"
          />
          <span aria-label="Gallery zoom" className="min-w-9 text-center text-xs text-muted tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <IconButton
            icon="plus"
            label="Zoom in"
            disabled={zoom >= GALLERY_ZOOM.max}
            onClick={() => commands.current?.zoomBy(1.2)}
            size={12}
            className="size-7"
          />
          <IconButton
            icon={moving ? "pause" : "play"}
            label={moving ? "Pause gallery motion" : "Play gallery motion"}
            onClick={() => commands.current?.toggleMotion()}
            size={12}
            className="size-7"
          />
        </div>
      </div>
      <p id={helpId} className="mt-2 text-xs text-muted">
        Drag to explore · Scroll to zoom
        <span className="sr-only">
          {" "}
          Use arrow keys to pan, plus and minus to zoom, or Enter to open the project nearest the center.
        </span>
      </p>
    </section>
  );
}
