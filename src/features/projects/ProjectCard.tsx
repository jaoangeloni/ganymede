import { Icon } from "../../components/Icon";
import { Picture } from "../../components/Picture";
import type { Reference, Space } from "../../types";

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
      <span aria-hidden className="project-cover">
        {(images.length ? images : [null, null, null]).map((reference, index) => (
          <span key={reference?.id ?? index} className="file-print pin-paper">
            <span className="print-image size-full">
              {reference ? (
                <Picture reference={reference} loading="lazy" />
              ) : (
                <span className="grid size-full place-items-center">
                  <Icon name="image" size={36} />
                </span>
              )}
            </span>
          </span>
        ))}
      </span>
      <span
        className="mt-2 block truncate pr-8 font-semibold decoration-2 underline-offset-2 group-focus-visible:text-primary-ink group-focus-visible:underline"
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
