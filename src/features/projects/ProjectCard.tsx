import { Picture } from "../../components/Picture";
import type { Reference, Space } from "../../types";

const FOLDER_STOCKS = ["var(--folder-indigo)", "var(--folder-ochre)", "var(--folder-clay)"];

interface Props {
  space: Space;
  refs: Record<string, Reference>;
  index: number;
  onOpen(): void;
}

export function ProjectCard({ space, refs, index, onOpen }: Props) {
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
      className="project-card block w-full rounded-xl p-2 text-left focus-visible:-outline-offset-2"
    >
      <span aria-hidden className="block rounded-lg bg-bg p-3 sm:p-4">
        <span
          className="project-cover"
          data-empty={!images.length && !note && !shape ? "" : undefined}
          style={{ "--folder-stock": FOLDER_STOCKS[index % FOLDER_STOCKS.length] }}
        >
          <span className="folder-back" />
          {images.map((reference) => (
            <span key={reference.id} className="file-print">
              <Picture reference={reference} sharp={false} loading="lazy" />
            </span>
          ))}
          {!images.length && note && <span className="file-print file-note">{note.text || "Note"}</span>}
          {!images.length && !note && shape && <span className="file-print file-shape">{shape.text}</span>}
        </span>
      </span>
      <span className="mt-2 block truncate pr-9 pl-1 font-semibold" data-tooltip={space.name}>
        {space.name}
      </span>
      <span className="mb-1 block pr-9 pl-1 text-xs text-muted tabular-nums">
        {count ? `${count} ${count === 1 ? "item" : "items"}` : "Empty canvas"}
      </span>
    </button>
  );
}
