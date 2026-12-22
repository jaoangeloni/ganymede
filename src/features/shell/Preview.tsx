import { useLayoutEffect, useRef } from "react";
import { Icon } from "../../components/Icon";
import { IconButton } from "../../components/IconButton";
import { Picture } from "../../components/Picture";
import { openExternal } from "../../lib/api";
import { siteOf } from "../../lib/library";
import { animate, leave } from "../../lib/motion";
import { closest } from "../../lib/platform";
import type { Reference } from "../../types";

interface Props {
  refs: Reference[];
  index: number;
  onIndex(index: number): void;
  onClose(): void;
}

const SWAP_PX = 28;

const thumbOf = (id: string) => document.querySelector<HTMLElement>(`[data-pin="${CSS.escape(id)}"] .print-image`);

function travel(id: string, dialog: Element, direction: "open" | "close") {
  const [thumb, large] = [thumbOf(id), dialog.querySelector("[data-image]")];
  if (!thumb || !large) return;
  const [to, from] = [thumb.getBoundingClientRect(), large.getBoundingClientRect()];
  const x = to.x + to.width / 2 - from.x - from.width / 2;
  const y = to.y + to.height / 2 - from.y - from.height / 2;
  const frames = [{ transform: `translate(${x}px, ${y}px) scale(${to.width / from.width})` }, { transform: "none" }];
  return direction === "open"
    ? animate(large, frames, 540, "soft")
    : animate(large, frames.reverse(), 360, "glide", { fill: "forwards" });
}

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

  const id = reference.id;
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element || element.open) return;
    element.showModal();
    travel(id, element, "open");
  }, [id]);

  useLayoutEffect(() => {
    const thumb = thumbOf(id);
    if (!thumb) return;
    thumb.style.visibility = "hidden";
    return () => {
      thumb.style.visibility = "";
    };
  }, [id]);

  async function close() {
    const element = dialog.current;
    if (!element || element.hasAttribute("data-leaving")) return;
    await Promise.allSettled([travel(id, element, "close")?.finished, leave(element)]);
    onClose();
  }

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
        void close();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") step(-1);
        if (event.key === "ArrowRight") step(1);
      }}
      onClick={(event) => {
        if (!closest(event.target, "button, [data-image]")) void close();
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none flex-col bg-transparent p-0 text-fg backdrop:animate-dim-in backdrop:bg-black/90 open:flex data-leaving:backdrop:animate-dim-out"
    >
      <div className="flex min-h-0 flex-1 items-center gap-4 px-4 pt-12">
        <IconButton
          icon="left"
          size={20}
          label="Previous"
          hidden={count < 2}
          onClick={() => step(-1)}
          className="size-10 animate-fade-in in-data-leaving:animate-fade-out"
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
          className="size-10 animate-fade-in in-data-leaving:animate-fade-out"
        />
      </div>

      <footer className="flex animate-fade-in items-center gap-4 px-8 py-5 in-data-leaving:animate-fade-out">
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
        onClick={() => void close()}
        className="absolute top-3 right-3 size-10 animate-fade-in in-data-leaving:animate-fade-out"
      />
    </dialog>
  );
}
