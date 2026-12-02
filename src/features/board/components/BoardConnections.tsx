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
  const stroke = { strokeLinecap: "round", strokeLinejoin: "round" } as const;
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
                className={`board-link group/link cursor-pointer transition-colors duration-150 ${picked ? "text-primary-ink" : "text-(--connection-ink) focus-within:text-primary-ink hover:text-primary-ink"}`}
              >
                <path
                  d={shaft}
                  pointerEvents="stroke"
                  className="fill-none stroke-transparent"
                  strokeWidth={16 / scale}
                />
                <path
                  d={shaft}
                  {...stroke}
                  className="fill-none stroke-current"
                  strokeWidth={(picked ? 2.5 : 1.9) / scale}
                />
                <path
                  d={arrow}
                  {...stroke}
                  pointerEvents="fill"
                  className="fill-current stroke-current"
                  strokeWidth={0.85 / scale}
                />
                {onRemove && (
                  <foreignObject x={middle.x - control / 2} y={middle.y - control / 2} width={control} height={control}>
                    <button
                      type="button"
                      aria-label="Remove connection"
                      onClick={() => onRemove(link.id)}
                      className={`grid size-full cursor-pointer place-items-center rounded-full border-primary-ink bg-surface text-primary-ink hover:border-danger hover:bg-danger hover:text-on-danger focus-visible:pointer-events-auto focus-visible:bg-primary focus-visible:text-on-primary focus-visible:opacity-100 focus-visible:outline-none ${picked ? "pointer-events-auto" : "pointer-events-none opacity-0 group-hover/link:pointer-events-auto group-hover/link:opacity-100"}`}
                      style={{ borderWidth: 1 / scale }}
                    >
                      <Icon name="close" size={14 / scale} />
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
          <path
            d={preview.shaft}
            {...stroke}
            className="fill-none stroke-primary-ink"
            strokeWidth={2 / scale}
            strokeDasharray={target ? undefined : `${4 / scale} ${4 / scale}`}
          />
          <path
            d={preview.arrow}
            {...stroke}
            className="fill-primary-ink stroke-primary-ink"
            strokeWidth={0.85 / scale}
          />
          {preview.anchor && (
            <circle
              cx={preview.anchor.x}
              cy={preview.anchor.y}
              r={4 / scale}
              className="fill-surface stroke-primary-ink"
              strokeWidth={1.5 / scale}
            />
          )}
        </LinkLayer>
      )}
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
