import { useState } from "react";
import { Icon } from "../../components/Icon";
import { Picture } from "../../components/Picture";
import { startDrag } from "../../lib/drag";
import { hasImageSize } from "../../lib/library";
import type { Reference } from "../../types";
import { PIN } from "../board/pins";

interface Props {
  pages: Reference[][];
  placed: Set<string>;
  onPlace(ref: Reference, card: HTMLElement): void;
  onMeasure(id: string, width: number, height: number): void;
  onNearEnd?(): void;
}

export function SearchGrid({ pages, placed, onPlace, onMeasure, onNearEnd }: Props) {
  return (
    <div
      className="min-h-0 flex-1 overflow-auto"
      tabIndex={0}
      role="region"
      aria-label="Image search results"
      onScroll={
        onNearEnd &&
        ((event) => {
          const list = event.currentTarget;
          if (list.scrollTop > 0 && list.scrollHeight - list.scrollTop - list.clientHeight < 280) onNearEnd();
        })
      }
      onWheel={
        onNearEnd &&
        ((event) => {
          const list = event.currentTarget;
          if (event.deltaY > 0 && !event.ctrlKey && list.scrollHeight <= list.clientHeight) onNearEnd();
        })
      }
      onKeyDown={
        onNearEnd &&
        ((event) => {
          const list = event.currentTarget;
          if (
            event.target === list &&
            list.scrollHeight <= list.clientHeight &&
            ["ArrowDown", "PageDown", "End"].includes(event.key)
          ) {
            event.preventDefault();
            onNearEnd();
          }
        })
      }
    >
      {pages.map((refs, index) => (
        <ResultPage
          key={refs[0].id}
          label={`Search results page ${index + 1}`}
          refs={refs}
          placed={placed}
          onPlace={onPlace}
          onMeasure={onMeasure}
        />
      ))}
    </div>
  );
}

function ResultPage({
  label,
  refs,
  placed,
  onPlace,
  onMeasure,
}: Omit<Props, "pages"> & { label: string; refs: Reference[] }) {
  const [left] = useState(() => leftColumn(refs.slice(1)));
  const [first, ...rest] = refs;
  const columns = [[first], rest.filter(({ id }) => left.has(id)), rest.filter(({ id }) => !left.has(id))];

  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-3 px-3 pt-2 pb-3 last:pb-9">
      {columns.map((column, index) => (
        <ul key={index} className="space-y-3 first:col-span-2">
          {column.map((ref, row) => (
            <li key={ref.id} {...(row < 4 && cascade(index && 2 * row + index))}>
              <Result reference={ref} added={placed.has(ref.id)} onPlace={onPlace} onMeasure={onMeasure} />
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

const cascade = (step: number) => ({
  className: "animate-result-in",
  style: { animationDelay: `${120 + 45 * step}ms` },
});

function leftColumn(refs: Reference[]) {
  const left = new Set<string>();
  let lead = 0;
  for (const ref of refs) {
    const height = hasImageSize(ref) ? ref.height / ref.width : 1;
    if (lead <= 0) left.add(ref.id);
    lead += lead <= 0 ? height : -height;
  }
  return left;
}

interface ResultProps extends Pick<Props, "onPlace" | "onMeasure"> {
  reference: Reference;
  added: boolean;
}

function Result({ reference, added, onPlace, onMeasure }: ResultProps) {
  const [dragging, setDragging] = useState(false);
  const sized = hasImageSize(reference);
  const name = reference.title || reference.alt || "Reference";

  return (
    <button
      type="button"
      draggable={!added && sized}
      disabled={!sized}
      aria-label={added ? `${name} · On canvas` : `Place ${name}`}
      aria-disabled={added || undefined}
      onDragStart={(event) => {
        startDrag(event, [reference.id]);
        setDragging(true);
      }}
      onDragEnd={() => setDragging(false)}
      onClick={(event) => {
        if (!added) onPlace(reference, event.currentTarget);
      }}
      className={`pin-paper relative block w-full touch-manipulation rounded-3xl transition-[translate,box-shadow] ${added || !sized ? "cursor-default" : "cursor-grab hover:-translate-y-0.5 active:cursor-grabbing"} ${dragging ? "opacity-40" : ""}`}
      style={{ padding: PIN.frame }}
    >
      <span
        style={{ aspectRatio: sized ? `${reference.width} / ${reference.height}` : "1" }}
        className={`print-image w-full ${added ? "opacity-55" : ""}`}
      >
        <Picture
          reference={reference}
          loading="lazy"
          fit="contain"
          onSize={!sized ? (width, height) => onMeasure(reference.id, width, height) : undefined}
        />
      </span>
      {added && (
        <span aria-hidden className="pointer-events-none absolute top-0 right-0 animate-seal">
          <Icon name="check" size={24} />
        </span>
      )}
    </button>
  );
}
