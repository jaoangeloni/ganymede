import type { ReactNode } from "react";
import { Icon } from "../../../components/Icon";
import { IconButton } from "../../../components/IconButton";
import type { BoardShape, Point } from "../../../types";
import { NOTE, SHAPE_COLORS, shapeColor, type ShapeColor } from "../pins";

interface Props {
  label: string;
  position: Point;
  editing?: boolean;
  onRemove(): void;
  children?: ReactNode;
}

export function ItemTools({ label, position, editing, onRemove, children }: Props) {
  return (
    <div
      data-item-tools
      role="group"
      aria-label={label}
      className="glass absolute z-20 flex h-10 origin-bottom -translate-x-1/2 -translate-y-full animate-tools-in items-center gap-0.5 rounded-[15px] px-[5px]"
      style={{
        left: `clamp(calc(var(--left) + 3.5rem), ${position.x}px, calc(100% - var(--right) - 3rem))`,
        top: Math.max(48, position.y - 14),
      }}
    >
      {children && (
        <>
          <span
            className="contents"
            onMouseDown={(event) => {
              if (editing && event.button === 0) event.preventDefault();
            }}
          >
            {children}
          </span>
          <Divider />
        </>
      )}
      <IconButton
        icon="trash"
        label="Remove (Del)"
        size={22}
        className="size-7.5 rounded-[10px] before:hidden"
        onClick={onRemove}
      />
    </div>
  );
}

const Divider = () => <span className="mx-1 h-5.5 w-px bg-line" />;

export function FontSize({ value = NOTE.fontSize, onChange }: { value?: number; onChange(size: number): void }) {
  const { min, max, step } = NOTE.fontRange;
  return (
    <>
      <span className="grid size-7.5 place-items-center">
        <Icon name="font" size={18} />
      </span>
      <IconButton
        icon="minus"
        size={18}
        label="Decrease font size"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - step))}
        className="size-7.5 rounded-[10px]"
      />
      <output aria-label="Font size in pixels" className="min-w-5.5 text-center text-[13px] tabular-nums">
        {value}
      </output>
      <IconButton
        icon="plus"
        size={18}
        label="Increase font size"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + step))}
        className="size-7.5 rounded-[10px]"
      />
    </>
  );
}

export function ShapeStyle({ shape, onChange }: { shape: BoardShape; onChange(style: Partial<BoardShape>): void }) {
  const current = shape.color ?? "blue";
  return (
    <>
      {(Object.keys(SHAPE_COLORS) as ShapeColor[]).map((color) => (
        <Option
          key={color}
          label={color[0].toUpperCase() + color.slice(1)}
          pressed={color === current}
          onClick={() => onChange({ color: color === "blue" ? undefined : color })}
        >
          <span className="shape-swatch size-4.5 rounded-full" style={{ "--shape": SHAPE_COLORS[color] }} />
        </Option>
      ))}
      <Divider />
      {[false, true].map((outline) => (
        <Option
          key={String(outline)}
          label={outline ? "Outline" : "Filled"}
          pressed={!!shape.outline === outline}
          onClick={() => onChange({ outline })}
        >
          <span
            className={`size-4.5 rounded-md border-2 border-(--shape) ${outline ? "" : "bg-(--shape)/35"}`}
            style={{ "--shape": shapeColor(shape) }}
          />
        </Option>
      ))}
    </>
  );
}

interface OptionProps {
  label: string;
  pressed: boolean;
  onClick(): void;
  children: ReactNode;
}

function Option({ label, pressed, onClick, children }: OptionProps) {
  return (
    <button
      type="button"
      aria-label={label}
      data-tooltip={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`icon-button size-7.5 rounded-[10px] ${pressed ? "glass-selected" : ""}`}
    >
      {children}
    </button>
  );
}
