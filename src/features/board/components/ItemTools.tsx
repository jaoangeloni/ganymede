import { IconButton } from "../../../components/IconButton";
import type { Point } from "../../../types";

const MIN_FONT_SIZE = 12;
const MAX_FONT_SIZE = 32;
const FONT_STEP = 2;

interface Props {
  position: Point;
  fontSize: number;
  editing: boolean;
  onChange(size: number): void;
}

export function NoteTools({ position, fontSize, editing, onChange }: Props) {
  return (
    <div
      data-note-tools
      role="group"
      aria-label="Note font size"
      className="workspace-toolbar absolute z-20 flex h-9 -translate-x-1/2 -translate-y-full items-center gap-0.5 rounded-lg bg-surface px-1"
      style={{
        left: `clamp(calc(var(--left) + 3rem), ${position.x}px, calc(100% - var(--right) - 3rem))`,
        top: Math.max(44, position.y),
      }}
      onMouseDown={(event) => {
        if (editing && event.button === 0) event.preventDefault();
      }}
    >
      <IconButton
        icon="minus"
        label="Decrease font size"
        disabled={fontSize <= MIN_FONT_SIZE}
        onClick={() => onChange(Math.max(MIN_FONT_SIZE, fontSize - FONT_STEP))}
        className="size-7"
      />
      <output aria-label="Font size in pixels" className="min-w-5 text-center text-xs tabular-nums">
        {fontSize}
      </output>
      <IconButton
        icon="plus"
        label="Increase font size"
        disabled={fontSize >= MAX_FONT_SIZE}
        onClick={() => onChange(Math.min(MAX_FONT_SIZE, fontSize + FONT_STEP))}
        className="size-7"
      />
    </div>
  );
}
