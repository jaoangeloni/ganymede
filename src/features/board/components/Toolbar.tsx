import { useLayoutEffect, useRef } from "react";
import { animate, easing } from "../../../lib/motion";
import { MOD } from "../../../lib/platform";
import type { IconName } from "../../../components/Icon";
import { IconButton } from "../../../components/IconButton";
import { zoomPercent } from "../camera";

const TOOLS = [
  { id: "select", icon: "cursor", label: "Select", key: "v" },
  { id: "note", icon: "note", label: "Note", key: "n" },
  { id: "shape", icon: "rectangle", label: "Rectangle", key: "r" },
  { id: "wand", icon: "wand", label: "Wand", key: "w" },
] as const satisfies readonly { id: string; icon: IconName; label: string; key: string }[];

export type Tool = (typeof TOOLS)[number]["id"];
export const toolForKey = (key: string) => TOOLS.find((tool) => tool.key === key)?.id;

const ZOOM_STEP = 1.25;
const BUTTON = 36;
const STEP = BUTTON + 5;

export function viewShortcut(key: string, onFit: () => void, onZoom: (factor?: number) => void): boolean {
  const keys: Record<string, () => void> = {
    e: onFit,
    "0": () => onZoom(),
    "=": () => onZoom(ZOOM_STEP),
    "+": () => onZoom(ZOOM_STEP),
    "-": () => onZoom(1 / ZOOM_STEP),
  };
  const run = keys[key];
  run?.();
  return run !== undefined;
}

interface Props {
  tool: Tool;
  onTool(tool: Tool): void;
  onImport(): void;
  zoom: { scale: number; onFit(): void; fitLabel: string; onActual(): void };
}

export function Toolbar({ tool, onTool, onImport, zoom }: Props) {
  const index = TOOLS.findIndex((item) => item.id === tool);
  const marker = useRef<HTMLSpanElement>(null);
  const previous = useRef(index);

  useLayoutEffect(() => {
    const [from, to] = [previous.current * STEP, index * STEP];
    previous.current = index;
    if (from === to || !marker.current) return;
    animate(
      marker.current,
      [
        { translate: `0 ${from}px`, height: `${BUTTON}px`, easing: "ease-in-out" },
        {
          translate: `0 ${Math.min(from, to)}px`,
          height: `${BUTTON + Math.abs(to - from)}px`,
          offset: 0.34,
          easing: easing("soft"),
        },
        { translate: `0 ${to}px`, height: `${BUTTON}px` },
      ],
      520,
      "linear",
    );
    const icon = marker.current.parentElement?.querySelector("[aria-pressed=true] > .icon");
    if (icon) animate(icon, [{ scale: 0.6 }, { scale: 1 }], 620, "jelly", { delay: 120 });
  }, [index]);

  return (
    <div className="pointer-events-none absolute inset-y-2 left-(--left) z-30 flex items-center-safe transition-[left] duration-(--base)">
      <div
        role="toolbar"
        aria-label="Tools"
        aria-orientation="vertical"
        className="glass pointer-events-auto flex flex-col items-center gap-[5px] rounded-2xl p-[5px]"
      >
        <div className="relative flex flex-col gap-[5px]">
          <span
            ref={marker}
            aria-hidden
            className="glass-selected absolute size-9 rounded-[11px]"
            style={{ translate: `0 ${index * STEP}px` }}
          />
          {TOOLS.map(({ id, icon, label, key }) => (
            <IconButton
              key={id}
              icon={icon}
              size={24}
              label={label}
              data-tooltip={`${label} (${key.toUpperCase()})`}
              aria-pressed={id === tool}
              onClick={() => onTool(id)}
              className="relative size-9 rounded-[11px]"
            />
          ))}
        </div>
        <Divider />
        <IconButton
          icon="image"
          size={24}
          label="Import image files"
          data-tooltip={`Import image files (${MOD}O)`}
          onClick={onImport}
          className="size-9 rounded-[11px]"
        />
        <Divider />
        <IconButton
          icon="fit"
          size={20}
          label={zoom.fitLabel}
          data-tooltip={`${zoom.fitLabel} (${MOD}E)`}
          onClick={zoom.onFit}
          className="size-9 rounded-[11px]"
        />
        <button
          type="button"
          onClick={zoom.onActual}
          data-tooltip={`Actual size (${MOD}0)`}
          aria-label={`Zoom ${zoomPercent(zoom.scale)}%, reset to actual size`}
          className="icon-button h-7 w-9 rounded-[11px] text-[13px] text-muted tabular-nums hover:text-fg"
        >
          <span>{zoomPercent(zoom.scale)}%</span>
        </button>
      </div>
    </div>
  );
}

const Divider = () => <span className="my-0.5 h-px w-5.5 bg-line" />;
