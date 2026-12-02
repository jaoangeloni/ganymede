import type { Box } from "../../../types";

export function ShapeSize({ box }: { box: Box }) {
  return (
    <span
      aria-hidden
      className="shape-size pointer-events-none absolute top-full left-1/2 mt-[calc(8px/var(--zoom))] -translate-x-1/2 rounded bg-primary whitespace-nowrap text-on-primary tabular-nums"
    >
      {box.w} × {box.h}
    </span>
  );
}

export function ShapeOutline({ box, z }: { box: Box; z: number }) {
  return (
    <div
      aria-hidden
      className="board-shape pointer-events-none absolute top-0 left-0 rounded-lg text-primary-ink"
      style={{ translate: `${box.x}px ${box.y}px`, width: box.w, height: box.h, zIndex: z }}
    >
      <ShapeSize box={box} />
    </div>
  );
}

export function ShapeLabel({
  id,
  text,
  editing,
  onText,
}: {
  id: string;
  text: string;
  editing: boolean;
  onText(id: string, text: string): void;
}) {
  const submit = (input: HTMLTextAreaElement) => onText(id, input.value.trim());
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden px-3 py-2 text-center">
      {editing ? (
        <textarea
          spellCheck={false}
          aria-label="Rectangle label"
          autoFocus
          data-scroll
          defaultValue={text}
          placeholder="Label…"
          rows={1}
          maxLength={500}
          onBlur={(event) => submit(event.currentTarget)}
          onKeyDown={(event) => {
            if (
              event.key === "Escape" ||
              (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing)
            ) {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
          className="field-sizing-content max-h-full w-full resize-none bg-transparent text-center outline-none select-text placeholder:text-muted"
        />
      ) : (
        <span className="max-h-full max-w-full overflow-hidden font-medium wrap-break-word whitespace-pre-wrap">
          {text}
        </span>
      )}
    </div>
  );
}
