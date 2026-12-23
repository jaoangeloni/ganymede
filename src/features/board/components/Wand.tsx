import { useLayoutEffect, useRef, type RefObject } from "react";
import { Icon } from "../../../components/Icon";
import type { Point } from "../../../types";
import { visibleArea } from "../camera";

const WAND = 40;
const MARGIN = 8;
const TOOLBAR = 56;

interface Props {
  input: RefObject<HTMLTextAreaElement | null>;
  pointer: RefObject<Point | null>;
  query: string;
  rounds: string;
  onQuery(query: string): void;
  onCast(): void;
  onClose(): void;
}

export function Wand({ input, pointer, query, rounds, onQuery, onCast, onClose }: Props) {
  const wand = useRef<HTMLSpanElement>(null);
  const form = useRef<HTMLFormElement>(null);

  useLayoutEffect(() => {
    const bar = form.current!;
    const canvas = bar.parentElement!;
    let at = pointer.current;

    const follow = () => {
      const { x, y } = canvas.getBoundingClientRect();
      const { left, width, height } = visibleArea(canvas);
      const tip = at ? { x: at.x - x, y: at.y - y } : { x: left + width / 2, y: height / 2 };
      const end = left + width - bar.offsetWidth - MARGIN;
      const below = tip.y + WAND + MARGIN;
      const above = tip.y - MARGIN - bar.offsetHeight;
      const fits = below + bar.offsetHeight + MARGIN <= height;
      wand.current!.style.translate = `${tip.x}px ${tip.y}px`;
      bar.style.translate = `${Math.max(left + TOOLBAR, Math.min(tip.x, end))}px ${fits ? below : above}px`;
    };
    const move = (event: PointerEvent) => {
      at = event;
      follow();
    };

    follow();
    const resized = new ResizeObserver(follow);
    resized.observe(bar);
    canvas.addEventListener("pointermove", move);
    return () => {
      resized.disconnect();
      canvas.removeEventListener("pointermove", move);
    };
  }, [pointer]);

  return (
    <>
      <form
        ref={form}
        role="search"
        aria-label="Scatter images"
        className="window-panel pointer-events-none absolute top-0 left-0 z-30 flex items-start gap-2 rounded-[18px] py-1.75 pr-2 pl-2.5 will-change-[translate] has-focus:outline-2 has-focus:outline-primary"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            onClose();
          } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            onCast();
          }
        }}
      >
        <Icon name="web" size={20} />
        <textarea
          ref={input}
          autoFocus
          rows={1}
          spellCheck={false}
          enterKeyHint="search"
          aria-label="Images to scatter"
          placeholder="Search images"
          maxLength={300}
          value={query}
          onFocus={({ target }) => target.setSelectionRange(query.length, query.length)}
          onChange={(event) => onQuery(event.target.value.replace(/\s*\n\s*/g, " "))}
          className="field-sizing-content max-h-25 max-w-56 resize-none bg-transparent pr-1.5 text-sm text-fg outline-none placeholder:text-muted"
        />
        {rounds && (
          <output aria-label="Rounds used" className="pr-1 text-xs leading-5 text-muted tabular-nums">
            {rounds}
          </output>
        )}
      </form>
      <span ref={wand} className="wand pointer-events-none absolute -top-1 -left-1 z-30 will-change-[translate]">
        <Icon name="wand" size={WAND} />
      </span>
    </>
  );
}
