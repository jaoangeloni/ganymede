import { faFolder } from "@fortawesome/free-solid-svg-icons";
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
  const note = notes?.at(-1);
  const shape = shapes?.at(-1);

  return (
    <button
      type="button"
      data-project={space.id}
      onClick={onOpen}
      className="project-card group block w-full px-3 pt-3 pb-2 text-left focus-visible:outline-none sm:px-4"
    >
      <span aria-hidden className="project-cover">
        {images.map((reference) => (
          <span key={reference.id} className="file-print">
            <Picture reference={reference} sharp={false} loading="lazy" />
          </span>
        ))}
        {!images.length && note && <span className="file-print file-note">{note.text || "Note"}</span>}
        {!images.length && !note && shape && <span className="file-print file-shape">{shape.text}</span>}
        <svg className="project-folder" viewBox="-32 -48 576 512">
          <path d={faFolder.icon[4] as string} />
        </svg>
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
