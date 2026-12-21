import type { ReactNode } from "react";
import { Icon } from "../../../components/Icon";
import type { BoardLink, Box } from "../../../types";
import { connectionPaths, type Linking } from "../connections";
import { frameOf, type Item } from "../geometry";

interface Props {
  links: BoardLink[];
  linking: Linking | null;
  selected: Set<string>;
  scale: number;
  raised: number;
  depthOf(id: string): number;
  itemOf(id: string): Item | undefined;
  onRemove?: (id: string) => void;
}

export function BoardConnections({ links, linking, selected, scale, raised, depthOf, itemOf, onRemove }: Props) {
  const planes = new Map<number, { link: BoardLink; from: Item; to: Item }[]>();
  for (const link of links) {
    const from = itemOf(link.from);
    const to = itemOf(link.to);
    if (!from || !to) continue;
    const level = Math.min(depthOf(link.from), depthOf(link.to)) - 1;
    const arrows = planes.get(level);
    if (arrows) arrows.push({ link, from, to });
    else planes.set(level, [{ link, from, to }]);
  }
  const source = linking && itemOf(linking.from);
  const target = linking?.to && itemOf(linking.to.id);
  const head = 9 / scale;
  const control = 24 / scale;
  const preview =
    linking && source && connectionPaths(source, target ?? linking.at, head, linking.side, linking.to?.side);
  return (
    <>
      {[...planes].map(([z, arrows]) => (
        <LinkLayer key={z} frame={frameOf(arrows.flatMap(({ from, to }) => [from, to]))} z={z}>
          {arrows.map(({ link, from, to }) => {
            const { shaft, arrow, middle } = connectionPaths(from, to, head, link.fromSide, link.toSide);
            const picked = selected.has(link.id);
            return (
              <g
                key={link.id}
                data-link={link.id}
                data-selected={picked || undefined}
                className={`board-link group/link animate-fade-in cursor-pointer transition-colors duration-150 ${picked ? "text-primary-ink" : "text-secondary focus-within:text-primary-ink hover:text-primary-ink"}`}
              >
                <path
                  d={shaft}
                  pointerEvents="stroke"
                  className="fill-none stroke-transparent"
                  strokeWidth={16 / scale}
                />
                <ConnectionMark shaft={shaft} arrow={arrow} scale={scale} width={picked ? 4 : 3.25} />
                {onRemove && (
                  <foreignObject x={middle.x - control / 2} y={middle.y - control / 2} width={control} height={control}>
                    <button
                      type="button"
                      aria-label="Remove connection"
                      onClick={() => onRemove(link.id)}
                      className={`floating-panel grid size-full cursor-pointer place-items-center rounded-full border-(--panel-line) hover:border-danger hover:bg-[color-mix(in_oklab,var(--danger)_10%,var(--surface))] focus-visible:pointer-events-auto focus-visible:opacity-100 ${picked ? "pointer-events-auto" : "pointer-events-none opacity-0 group-hover/link:pointer-events-auto group-hover/link:opacity-100"}`}
                      style={{ borderWidth: 1 / scale }}
                    >
                      <Icon name="close" size={13 / scale} />
                    </button>
                  </foreignObject>
                )}
              </g>
            );
          })}
        </LinkLayer>
      ))}
      {linking && source && preview && (
        <LinkLayer frame={frameOf([source, target ?? { ...linking.at, w: 0, h: 0 }])} z={raised} hidden>
          <g className="board-link text-primary-ink">
            <ConnectionMark shaft={preview.shaft} arrow={preview.arrow} scale={scale} width={3.25} dashed={!target} />
            {preview.anchor && (
              <circle
                cx={preview.anchor.x}
                cy={preview.anchor.y}
                r={4 / scale}
                className="fill-(--link-highlight) stroke-[var(--link-edge,currentColor)]"
                strokeWidth={1.5 / scale}
              />
            )}
          </g>
        </LinkLayer>
      )}
    </>
  );
}

function ConnectionMark({
  shaft,
  arrow,
  scale,
  width,
  dashed,
}: {
  shaft: string;
  arrow: string;
  scale: number;
  width: number;
  dashed?: boolean;
}) {
  return (
    <>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? 4 / scale : undefined}>
        <path d={shaft} className="stroke-[var(--link-edge,none)]" strokeWidth={width / scale} />
        <path d={shaft} className="stroke-(--link-highlight)" strokeWidth={(width - 1.5) / scale} />
      </g>
      <path
        d={arrow}
        strokeLinejoin="round"
        className="board-link-head fill-(--link-highlight) stroke-[var(--link-edge,none)]"
        strokeWidth={1 / scale}
      />
    </>
  );
}

function LinkLayer({ frame, z, hidden, children }: { frame: Box; z: number; hidden?: boolean; children: ReactNode }) {
  return (
    <svg
      aria-hidden={hidden}
      className="pointer-events-none absolute overflow-visible"
      style={{ left: frame.x, top: frame.y, width: frame.w, height: frame.h, zIndex: z }}
      viewBox={`${frame.x} ${frame.y} ${frame.w} ${frame.h}`}
    >
      {children}
    </svg>
  );
}
