import { MOD } from "../../../lib/platform";
import { Icon, type IconName } from "../../../components/Icon";
import { zoomPercent } from "../camera";

const TOOLS = [
  { id: "select", icon: "cursor", label: "Select", key: "v" },
  { id: "note", icon: "note", label: "Note", key: "n" },
  { id: "shape", icon: "rectangle", label: "Rectangle", key: "r" },
] as const satisfies readonly { id: string; icon: IconName; label: string; key: string }[];

export type Tool = (typeof TOOLS)[number]["id"];
export const toolForKey = (key: string) => TOOLS.find((tool) => tool.key === key)?.id;

const SIZE = 32;
const GAP = 2;
const ZOOM_STEP = 1.25;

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
  const button =
    "relative grid shrink-0 place-items-center rounded-md transition-[color,background-color,scale] duration-150 active:scale-90";

  return (
    <div className="pointer-events-none absolute inset-y-2 left-(--left) z-30 flex items-center-safe transition-[left] duration-230 ease-swift">
      <div
        role="toolbar"
        aria-label="Tools"
        aria-orientation="vertical"
        className="workspace-toolbar pointer-events-auto flex flex-col items-center gap-0.5 rounded-xl bg-surface p-1"
      >
        <div className="relative flex flex-col" style={{ gap: GAP }}>
          <span
            aria-hidden
            className={`absolute top-0 left-0 rounded-md transition-[translate,opacity,background-color] duration-260 ease-swift ${tool === "note" ? "bg-secondary" : "bg-primary"}`}
            style={{
              width: SIZE,
              height: SIZE,
              translate: `0 ${index * (SIZE + GAP)}px`,
            }}
          />
          {TOOLS.map((item) => {
            const on = item.id === tool;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={on}
                onClick={() => onTool(item.id)}
                data-tooltip={`${item.label} (${item.key.toUpperCase()})`}
                aria-label={item.label}
                className={`${button} ${on ? "" : "hover:bg-primary/10"}`}
                style={{ width: SIZE, height: SIZE }}
              >
                <Icon name={item.icon} size={16} />
              </button>
            );
          })}
        </div>
        <span className="my-1 h-px w-5 bg-line" />
        <button
          type="button"
          onClick={onImport}
          data-tooltip={`Import image files (${MOD}O)`}
          aria-label="Import image files"
          className={`${button} hover:bg-primary/10`}
          style={{ width: SIZE, height: SIZE }}
        >
          <Icon name="image" size={16} />
        </button>
        <span className="my-1 h-px w-5 bg-line" />
        <button
          type="button"
          onClick={zoom.onFit}
          data-tooltip={`${zoom.fitLabel} (${MOD}E)`}
          aria-label={zoom.fitLabel}
          className={`${button} hover:bg-primary/10`}
          style={{ width: SIZE, height: SIZE }}
        >
          <Icon name="fit" size={16} />
        </button>
        <button
          type="button"
          onClick={zoom.onActual}
          data-tooltip={`Actual size (${MOD}0)`}
          aria-label={`Zoom ${zoomPercent(zoom.scale)}%, reset to actual size`}
          className={`${button} text-xs text-muted tabular-nums hover:bg-primary/10 hover:text-primary-ink`}
          style={{ width: SIZE, height: 26 }}
        >
          {zoomPercent(zoom.scale)}%
        </button>
      </div>
    </div>
  );
}
