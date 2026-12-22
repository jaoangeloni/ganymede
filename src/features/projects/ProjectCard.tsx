import { ElementIcons } from "../../components/ElementIcons";
import { Picture } from "../../components/Picture";
import type { Reference, Space } from "../../types";
import { PIN } from "../board/pins";

interface Props {
  space: Space;
  refs: Record<string, Reference>;
  onOpen(): void;
}

export function ProjectCard({ space, refs, onOpen }: Props) {
  const { pins, order, notes, shapes } = space.board;
  const pinned = new Set(pins.map(({ refId }) => refId));
  const images = [...new Set([...(order ?? []).filter((id) => pinned.has(id)), ...pinned])]
    .flatMap((id) => refs[id] ?? [])
    .slice(-3);
  const count = pins.length + (notes?.length ?? 0) + (shapes?.length ?? 0);

  return (
    <button
      type="button"
      data-project={space.id}
      onClick={onOpen}
      className="project-card group block w-full px-3 pt-[calc(0.375rem+10%)] pb-2 text-left focus-visible:outline-none sm:px-4"
    >
      {images.length ? (
        <span aria-hidden className="pointer-events-none relative grid aspect-9/8 place-items-center">
          {images.map((reference) => (
            <span key={reference.id} className="file-print pin-paper" style={{ padding: PIN.frame }}>
              <span className="print-image size-full">
                <Picture reference={reference} loading="lazy" />
              </span>
            </span>
          ))}
        </span>
      ) : (
        <ElementIcons
          size={32}
          className="aspect-9/8 items-center transition-[translate] duration-(--slow) ease-soft group-hover:-translate-y-1 group-focus-visible:-translate-y-1"
        />
      )}
      <span
        className="mt-2 block truncate pr-8 font-semibold decoration-2 underline-offset-2 group-focus-visible:text-primary group-focus-visible:underline"
        data-tooltip={space.name}
      >
        {space.name}
      </span>
      <span className="block pr-8 text-xs text-muted tabular-nums">
        {count ? `${count} ${count === 1 ? "item" : "items"}` : "Empty canvas"}
      </span>
    </button>
  );
}
