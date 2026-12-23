import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { Picture } from "../../components/Picture";
import { Reflow } from "../../components/Reflow";
import { startDrag } from "../../lib/drag";
import { hasImageSize } from "../../lib/library";
import type { Reference } from "../../types";
import { PIN } from "../board/pins";
import { useColumns } from "./useColumns";

const CASCADE = 9;

interface Props {
  refs: Reference[];
  placed: Set<string>;
  onPlace(ref: Reference, card: HTMLElement): void;
  onMeasure(id: string, width: number, height: number): void;
  onNearEnd?(): void;
}

export function SearchGrid({ refs, placed, onPlace, onMeasure, onNearEnd }: Props) {
  const region = useRef<HTMLDivElement>(null);

  const available = refs.filter(({ id }) => !placed.has(id));
  const first = available.filter((ref) => ref === refs[0]);
  const columns = useColumns(available.filter((ref) => ref !== refs[0]));
  const opening = refs.slice(0, CASCADE);

  const taken = refs.length - available.length;
  const refill = useEffectEvent(() => {
    if (taken && isNearEnd(region.current!)) onNearEnd?.();
  });
  useEffect(() => refill(), [taken]);

  const place = (ref: Reference, card: HTMLElement) => {
    const cards = () => [...region.current!.querySelectorAll<HTMLElement>("button:enabled")];
    const index = cards().indexOf(card);
    flushSync(() => onPlace(ref, card));
    const left = cards();
    (left[index] ?? left.at(-1) ?? region.current)?.focus({ preventScroll: true });
  };

  return (
    <div
      ref={region}
      className="min-h-0 flex-1 overflow-auto"
      tabIndex={0}
      role="region"
      aria-label="Image search results"
      onScroll={
        onNearEnd &&
        ((event) => {
          const list = event.currentTarget;
          if (list.scrollTop > 0 && isNearEnd(list)) onNearEnd();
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
      <div onKeyDown={crossColumns} className="grid grid-cols-2 gap-3 px-3 pt-2 pb-9">
        {[first, ...columns].map((list, index) => (
          <Reflow key={index} className="space-y-3 first:col-span-2 first:empty:hidden">
            {list.map((ref) => (
              <li key={ref.id} data-row={ref.id} {...cascade(opening.indexOf(ref))}>
                <Result reference={ref} onPlace={place} onMeasure={onMeasure} />
              </li>
            ))}
          </Reflow>
        ))}
      </div>
    </div>
  );
}

const isNearEnd = (list: HTMLElement) => list.scrollHeight - list.scrollTop - list.clientHeight < 280;

function crossColumns(event: KeyboardEvent<HTMLElement>) {
  const column = ["ArrowLeft", "ArrowRight"].indexOf(event.key);
  if (column < 0 || !(event.target instanceof HTMLElement)) return;
  const { top } = event.target.getBoundingClientRect();
  const distance = (card: HTMLElement) => Math.abs(card.getBoundingClientRect().top - top);
  const cards = event.currentTarget.children[column + 1].querySelectorAll<HTMLElement>("button:enabled");
  [...cards].sort((a, b) => distance(a) - distance(b))[0]?.focus();
}

const cascade = (step: number) =>
  step >= 0 && { className: "animate-result-in", style: { animationDelay: `${120 + 45 * step}ms` } };

interface ResultProps extends Pick<Props, "onPlace" | "onMeasure"> {
  reference: Reference;
}

function Result({ reference, onPlace, onMeasure }: ResultProps) {
  const [dragging, setDragging] = useState(false);
  const sized = hasImageSize(reference);
  const name = reference.title || reference.alt || "Reference";

  return (
    <button
      type="button"
      draggable={sized}
      disabled={!sized}
      aria-label={`Place ${name}`}
      onDragStart={(event) => {
        startDrag(event, [reference.id]);
        setDragging(true);
      }}
      onDragEnd={() => setDragging(false)}
      onClick={(event) => {
        if (event.detail < 2) onPlace(reference, event.currentTarget);
      }}
      className={`pin-paper relative block w-full touch-manipulation rounded-3xl transition-[translate,box-shadow] ${sized ? "cursor-grab hover:-translate-y-0.5 active:cursor-grabbing" : "cursor-default"} ${dragging ? "opacity-40" : ""}`}
      style={{ padding: PIN.frame }}
    >
      <span
        style={{ aspectRatio: sized ? `${reference.width} / ${reference.height}` : "1" }}
        className="print-image w-full"
      >
        <Picture
          reference={reference}
          loading="lazy"
          fit="contain"
          onSize={!sized ? (width, height) => onMeasure(reference.id, width, height) : undefined}
        />
      </span>
    </button>
  );
}
