import type { ReactNode } from "react";
import { Icon } from "../../../components/Icon";
import { IconButton } from "../../../components/IconButton";
import type { BoardShape, Point } from "../../../types";
import { SHAPE_COLORS, shapeColor, type ShapeColor } from "../pins";

const MIN_FONT_SIZE = 12;
const MAX_FONT_SIZE = 32;
const FONT_STEP = 2;

function FloatingTools({
  label,
  position,
  editing,
  children,
}: {
  label: string;
  position: Point;
  editing: boolean;
  children: ReactNode;
}) {
  return (
    <div
      data-item-tools
      role="group"
      aria-label={label}
      className="workspace-toolbar absolute z-20 flex h-9 origin-bottom -translate-x-1/2 -translate-y-full animate-menu-in items-center gap-0.5 rounded-lg px-1"
      style={{
        left: `clamp(calc(var(--left) + 3rem), ${position.x}px, calc(100% - var(--right) - 3rem))`,
        top: Math.max(44, position.y),
        "--menu-from": "4px",
      }}
      onMouseDown={(event) => {
        if (editing && event.button === 0) event.preventDefault();
      }}
    >
      {children}
    </div>
  );
}

interface NoteProps {
  position: Point;
  fontSize: number;
  editing: boolean;
  onChange(size: number): void;
}

export function NoteTools({ position, fontSize, editing, onChange }: NoteProps) {
  return (
    <FloatingTools label="Note font size" position={position} editing={editing}>
      <span className="grid size-7 place-items-center">
        <Icon name="font" />
      </span>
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
    </FloatingTools>
  );
}

interface ShapeProps {
  position: Point;
  shape: BoardShape;
  onChange(style: Partial<BoardShape>): void;
}

export function ShapeTools({ position, shape, onChange }: ShapeProps) {
  const color = shape.color ?? "blue";
  const option =
    "grid size-7 place-items-center rounded-md transition-[background-color,scale] duration-150 hover:bg-primary/10 active:scale-90 aria-pressed:bg-primary/20";
  return (
    <FloatingTools label="Rectangle style" position={position} editing={false}>
      {Object.entries(SHAPE_COLORS).map(([name, value]) => {
        const label = name[0].toUpperCase() + name.slice(1);
        return (
          <button
            key={name}
            type="button"
            aria-label={label}
            data-tooltip={label}
            aria-pressed={color === name}
            onClick={() => onChange({ color: name === "blue" ? undefined : (name as Exclude<ShapeColor, "blue">) })}
            className={option}
          >
            <span
              className={`shape-swatch size-4 rounded-full ${color === name ? "ring-2 ring-primary-ink ring-offset-1 ring-offset-surface" : ""}`}
              style={{ "--shape": value }}
            />
          </button>
        );
      })}
      <span className="mx-1 h-5 w-px bg-line" />
      {[false, true].map((outline) => (
        <button
          key={String(outline)}
          type="button"
          aria-label={outline ? "Outline" : "Filled"}
          data-tooltip={outline ? "Outline" : "Filled"}
          aria-pressed={!!shape.outline === outline}
          onClick={() => onChange({ outline })}
          className={option}
          style={{ "--shape": shapeColor(shape) }}
        >
          <span
            className="size-3.5 rounded-sm border border-(--shape)"
            style={{ background: outline ? undefined : "color-mix(in oklab, var(--shape) 35%, var(--surface))" }}
          />
        </button>
      ))}
    </FloatingTools>
  );
}
