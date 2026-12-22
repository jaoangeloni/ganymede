import { useLayoutEffect, useRef } from "react";
import { Icon } from "../../components/Icon";
import { IconButton } from "../../components/IconButton";
import { Picture } from "../../components/Picture";
import { openExternal } from "../../lib/api";
import { siteOf } from "../../lib/library";
import { closest } from "../../lib/platform";
import type { Reference } from "../../types";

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
      className={`relative overflow-hidden rounded-3xl ${direction ? "animate-swap" : ""}`}
      style={{
        width: `min(100cqw, calc(100cqh * ${ratio}))`,
        aspectRatio: `${reference.width || 1} / ${reference.height || 1}`,
        "--swap-x": `${direction * SWAP_PX}px`,
      }}
    >
      <Picture reference={reference} resolution="original" alt={reference.alt ?? reference.title ?? ""} fit="contain" />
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

  const step = (by: number) => onIndex((index + by + count) % count);

  return (
    <dialog
      ref={dialog}
      data-theme="dark"
      aria-label="Reference"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") step(-1);
        if (event.key === "ArrowRight") step(1);
      }}
      onClick={(event) => {
        if (!closest(event.target, "button, [data-image]")) onClose();
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none flex-col bg-black/90 p-0 text-fg open:flex"
    >
      <div className="flex min-h-0 flex-1 items-center gap-4 px-4 pt-12">
        <IconButton
          icon="left"
          size={20}
          label="Previous"
          hidden={count < 2}
          onClick={() => step(-1)}
          className="size-10"
        />
        <div className="grid h-full min-w-0 flex-1 place-items-center" style={{ containerType: "size" }}>
          <Large key={reference.id} reference={reference} direction={seen.current.direction} />
        </div>
        <IconButton
          icon="right"
          size={20}
          label="Next"
          hidden={count < 2}
          onClick={() => step(1)}
          className="size-10"
        />
      </div>

      <footer className="flex items-center gap-4 px-8 py-5">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate font-display text-xl leading-none font-semibold tracking-tight">
            {reference.title ?? reference.alt ?? "Untitled"}
          </span>
          <span className="truncate text-xs text-muted">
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
            className="press glass-hover flex h-9 items-center gap-2 rounded-full px-4"
          >
            <Icon name="external" /> Open original page
          </button>
        )}
      </footer>
      <IconButton
        icon="close"
        size={20}
        label="Close"
        autoFocus
        onClick={onClose}
        className="absolute top-3 right-3 size-10"
      />
    </dialog>
  );
}
