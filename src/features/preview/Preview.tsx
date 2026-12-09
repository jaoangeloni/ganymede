import { useLayoutEffect, useRef } from "react";
import { Icon } from "../../components/Icon";
import { Picture } from "../../components/Picture";
import { openExternal } from "../../lib/api";
import { closest } from "../../lib/platform";
import type { Reference } from "../../types";
import { siteOf } from "../../lib/library";

interface Props {
  refs: Reference[];
  index: number;
  onIndex(index: number): void;
  onClose(): void;
}

const SWAP_PX = 28;

function Large({ reference, direction }: { reference: Reference; direction: number }) {
  const ratio = reference.width / reference.height || 1;
  return (
    <div
      data-image
      className={`relative ${direction ? "animate-swap" : ""}`}
      style={{
        width: `min(100cqw, calc(100cqh * ${ratio}))`,
        aspectRatio: `${reference.width || 1} / ${reference.height || 1}`,
        "--swap-x": `${direction * SWAP_PX}px`,
      }}
    >
      <Picture reference={reference} sharp alt={reference.alt ?? reference.title ?? ""} fit="contain" />
    </div>
  );
}

export function Preview({ refs, index, onIndex, onClose }: Props) {
  const reference = refs[index];
  const count = refs.length;
  const dialog = useRef<HTMLDialogElement>(null);
  const seen = useRef({ index, direction: 0 });
  if (seen.current.index !== index) {
    const step = index - seen.current.index;
    seen.current = { index, direction: Math.abs(step) > 1 ? -Math.sign(step) : Math.sign(step) };
  }

  useLayoutEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  if (!reference) return null;
  const origin = siteOf(reference) || (reference.source === "local" ? "Local file" : "");

  const arrow = (direction: "left" | "right") => (
    <button
      type="button"
      aria-label={direction === "left" ? "Previous" : "Next"}
      data-tooltip={direction === "left" ? "Previous" : "Next"}
      onClick={() => onIndex(direction === "left" ? (index - 1 + count) % count : (index + 1) % count)}
      className="grid size-10 shrink-0 place-items-center rounded-md text-white/70 transition-[color,background-color,scale] duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-white active:scale-90"
    >
      <Icon name={direction} size={20} />
    </button>
  );

  return (
    <dialog
      ref={dialog}
      aria-label="Reference"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") onIndex((index - 1 + count) % count);
        if (event.key === "ArrowRight") onIndex((index + 1) % count);
      }}
      onClick={(event) => {
        if (!closest(event.target, "button, [data-image]")) onClose();
      }}
      className="reference-preview fixed inset-0 m-0 h-full max-h-none w-full max-w-none animate-fade-in flex-col bg-black/90 p-0 text-white backdrop:bg-black/70 open:flex"
    >
      <div className="flex min-h-0 flex-1 items-center gap-4 px-4 pt-12">
        {count > 1 ? arrow("left") : <span className="size-10" />}
        <div className="grid h-full min-w-0 flex-1 place-items-center" style={{ containerType: "size" }}>
          <Large key={reference.id} reference={reference} direction={seen.current.direction} />
        </div>
        {count > 1 ? arrow("right") : <span className="size-10" />}
      </div>

      <footer className="flex items-center gap-4 px-8 py-5">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate font-display text-xl leading-none font-semibold tracking-tight">
            {reference.title ?? reference.alt ?? "Untitled"}
          </span>
          <span className="truncate text-xs text-white/60">
            {[
              reference.author,
              origin,
              `${reference.width}×${reference.height}`,
              count > 1 && `${index + 1} of ${count}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </div>
        {reference.sourceUrl && (
          <button
            type="button"
            onClick={() => openExternal(reference.sourceUrl)}
            className="press flex h-9 items-center gap-1.5 rounded-md px-3 hover:bg-white/10 focus-visible:outline-white"
          >
            <Icon name="external" size={14} /> Open original page
          </button>
        )}
      </footer>
      <button
        type="button"
        autoFocus
        onClick={onClose}
        aria-label="Close"
        data-tooltip="Close"
        className="absolute top-3 right-3 grid size-10 place-items-center rounded-md text-white/70 transition-[color,background-color,scale] duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-white active:scale-90"
      >
        <Icon name="close" size={20} />
      </button>
    </dialog>
  );
}
