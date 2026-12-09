import { useState } from "react";
import { Picture } from "../../components/Picture";
import { startDrag } from "../../lib/drag";
import { hasImageSize } from "../../lib/library";
import type { Point, Reference } from "../../types";

interface Props {
  pages: Reference[][];
  placed: Set<string>;
  onPlace(ref: Reference, from: Point): void;
  onMeasure(id: string, width: number, height: number): void;
  onNearEnd?(): void;
}

export function SearchGrid({ pages, placed, onPlace, onMeasure, onNearEnd }: Props) {
  const [dragging, setDragging] = useState("");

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
        <ul
          key={refs[0].id}
          aria-label={`Search results page ${index + 1}`}
          className="columns-2 gap-2.5 px-3 pt-1 pb-2 last:pb-6"
        >
          {refs.map((ref, index) => {
            const added = placed.has(ref.id);
            const sized = hasImageSize(ref);
            const name = ref.title || ref.alt || "Reference";

            return (
              <li
                key={ref.id}
                className="search-result relative break-inside-avoid pb-2.5"
                style={{ "--result-delay": `${Math.min(index, 5) * 22}ms` }}
              >
                <button
                  type="button"
                  draggable={!added && sized}
                  disabled={!sized}
                  aria-label={added ? `${name} · On canvas` : `Place ${name}`}
                  aria-disabled={added || undefined}
                  onDragStart={(event) => {
                    startDrag(event, [ref.id]);
                    setDragging(ref.id);
                  }}
                  onDragEnd={() => setDragging("")}
                  onClick={(event) => {
                    if (added) return;
                    const box = event.currentTarget.getBoundingClientRect();
                    onPlace(ref, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
                  }}
                  className={`relative block w-full touch-manipulation overflow-hidden rounded-sm bg-skeleton inset-ring-1 inset-ring-line transition-[opacity,scale] duration-200 ease-swift ${added || !sized ? "cursor-default" : "cursor-grab hover:scale-[1.02] active:scale-[0.98] active:cursor-grabbing"} ${dragging === ref.id ? "opacity-40" : ""}`}
                  style={{ aspectRatio: sized ? `${ref.width} / ${ref.height}` : "1" }}
                >
                  <span className={`block size-full transition-opacity duration-200 ${added ? "opacity-60" : ""}`}>
                    <Picture
                      reference={ref}
                      sharp={false}
                      loading="lazy"
                      fit="contain"
                      onSize={!sized ? (width, height) => onMeasure(ref.id, width, height) : undefined}
                    />
                  </span>
                  {added && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 animate-appear rounded-[inherit] border-3 border-dotted border-secondary"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}
