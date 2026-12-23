import type { ReactNode } from "react";

const HUES = ["azure", "iris", "lemon", "coral", "ink"] as const;
type Hue = (typeof HUES)[number];

export function IconGradients() {
  return (
    <svg aria-hidden width="0" height="0" className="pointer-events-none absolute">
      <defs>
        {HUES.map((hue) => (
          <linearGradient key={hue} id={hue} x1=".25" x2=".6" y2="1">
            <stop stopColor={`var(--${hue}-light)`} />
            <stop offset=".42" stopColor={`var(--${hue})`} />
            <stop offset="1" stopColor={`var(--${hue}-deep)`} />
          </linearGradient>
        ))}
        <linearGradient id="rim" x2=".25" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".48" stopColor="#fff" stopOpacity=".26" />
          <stop offset="1" stopColor="var(--azure-light)" stopOpacity=".84" />
        </linearGradient>
        <radialGradient id="glow" cx=".72" cy="1.1" r=".58">
          <stop stopColor="#ecfbff" />
          <stop offset=".4" stopColor="var(--azure-light)" stopOpacity=".78" />
          <stop offset="1" stopColor="var(--azure-light)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="warm-glow" cx=".72" cy="1.1" r=".58">
          <stop stopColor="#fffdf0" />
          <stop offset=".4" stopColor="#fff3b8" stopOpacity=".8" />
          <stop offset="1" stopColor="#fff3b8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lens" x1=".2" x2=".75" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#c4f3ff" />
        </linearGradient>
        <clipPath id="slice" clipPathUnits="objectBoundingBox">
          <path d="M0 0H1V.13L0 .63Z" />
        </clipPath>
      </defs>
    </svg>
  );
}

const Outlined = ({ hue, d, fill }: { hue: Hue; d: string; fill: string }) => (
  <path d={d} fill={fill} stroke={`var(--${hue}-edge)`} strokeWidth="1.2" strokeLinejoin="round" />
);

interface GlassProps {
  hue: Hue;
  d: string;
  inner: string;
  children?: ReactNode;
}

function Glass({ hue, d, inner, children }: GlassProps) {
  const warm = hue === "lemon" || hue === "coral";
  return (
    <g strokeLinejoin="round">
      <Outlined hue={hue} d={d} fill={`url(#${hue})`} />
      <path d={inner} fill={warm ? "url(#warm-glow)" : "url(#glow)"} />
      {children}
      <path d={inner} fill="#fff" opacity=".32" clipPath="url(#slice)" />
      <path d={inner} fill="none" stroke="url(#rim)" />
    </g>
  );
}

const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

interface TileProps {
  hue: Hue;
  x: number;
  y: number;
  w: number;
  h?: number;
  r: number;
  children?: ReactNode;
}

const RIM_INSET = 1.2;

function Tile({ hue, x, y, w, h = w, r, children }: TileProps) {
  const inner = box(x + RIM_INSET, y + RIM_INSET, w - 2 * RIM_INSET, h - 2 * RIM_INSET, Math.max(0.4, r - RIM_INSET));
  return (
    <Glass hue={hue} d={box(x, y, w, h, r)} inner={inner}>
      {children}
    </Glass>
  );
}

const Ball = ({ hue, x, y, r, children }: { hue: Hue; x: number; y: number; r: number; children?: ReactNode }) => (
  <Tile hue={hue} x={x - r} y={y - r} w={2 * r} r={r}>
    {children}
  </Tile>
);

const Detail = ({ d, width = 1.8, color = "#fff" }: { d: string; width?: number; color?: string }) => (
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
);

const Rod = ({ hue, d, width = 2 }: { hue: Hue; d: string; width?: number }) => (
  <g fill="none" strokeLinecap="round">
    <path d={d} stroke={`var(--${hue}-edge)`} strokeWidth={width + 2.2} />
    <path d={d} stroke={`var(--${hue})`} strokeWidth={width} />
  </g>
);

function GlassLine({ hue, d }: { hue: Hue; d: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={`var(--${hue}-edge)`} strokeWidth="4.6" />
      <path d={d} stroke={`url(#${hue})`} strokeWidth="2.4" />
      <path d={d} stroke="#fff" strokeOpacity=".5" strokeWidth="2.4" clipPath="url(#slice)" />
    </g>
  );
}

const picture = (
  <Tile hue="azure" x={1.5} y={2.75} w={21} h={18.5} r={5}>
    <circle cx="16.4" cy="8.4" r="2.2" fill="#fff" />
    <path d="M2.7 15.2 7 10.6a1.7 1.7 0 0 1 2.5 0l8.9 9.45H6.5a3.8 3.8 0 0 1-3.8-3.8Z" fill="#fff" opacity=".6" />
    <path d="m9.2 20.05 5.5-5.6a1.7 1.7 0 0 1 2.4 0l4.2 4.1a3.8 3.8 0 0 1-3.3 1.5Z" fill="#fff" />
  </Tile>
);

const lens = (
  <g>
    <Rod hue="iris" d="m19 19 2.9 2.9" />
    <circle cx="16.2" cy="16.2" r="5" fill="url(#lens)" stroke="var(--iris-edge)" strokeWidth="3.6" />
    <circle cx="16.2" cy="16.2" r="5" fill="none" stroke="url(#iris)" strokeWidth="1.6" />
    <Detail d="M13.9 15.8a2.5 2.5 0 0 1 1.8-1.9" width={1.2} />
  </g>
);

const UP = {
  d: "M10.6 2.8q1.4-1.4 2.8 0l8 8q1.4 1.8-.8 2H16v7q0 2-2 2h-4q-2 0-2-2v-7H3.4q-2.2-.2-.8-2Z",
  inner: "M4.7 11.6 12 4.2l7.3 7.4h-4.5v8.9H9.2v-8.9Z",
};
const DOWN = {
  d: "M10.6 21.2q1.4 1.4 2.8 0l8-8q1.4-1.8-.8-2H16v-7q0-2-2-2h-4q-2 0-2 2v7H3.4q-2.2.2-.8 2Z",
  inner: "M4.7 12.4 12 19.8l7.3-7.4h-4.5V3.5H9.2v8.9Z",
};

export const glassIcons = {
  top: (
    <g>
      <Tile hue="azure" x={3} y={0.9} w={18} h={3.8} r={1.9} />
      <g transform="translate(0 4.3) scale(1 .82)">
        <Glass hue="azure" {...UP} />
      </g>
    </g>
  ),
  raise: <Glass hue="azure" {...UP} />,
  lower: <Glass hue="iris" {...DOWN} />,
  bottom: (
    <g>
      <Tile hue="iris" x={3} y={19.3} w={18} h={3.8} r={1.9} />
      <g transform="translate(0 .1) scale(1 .82)">
        <Glass hue="iris" {...DOWN} />
      </g>
    </g>
  ),
  eye: (
    <g>
      <Outlined
        hue="azure"
        d="M1.6 13q-.8-1 0-2Q5.8 4.6 12 4.6T22.4 11q.8 1 0 2-4.2 6.4-10.4 6.4T1.6 13Z"
        fill="url(#lens)"
      />
      <Ball hue="azure" x={12} y={12} r={5.7}>
        <circle cx="12" cy="12" r="2.3" fill="var(--azure-edge)" />
      </Ball>
    </g>
  ),
  pencil: (
    <g transform="rotate(42 12 12)">
      <Outlined hue="lemon" d="M8 16h8l-3.1 7a1 1 0 0 1-1.8 0Z" fill="var(--lemon-light)" />
      <path d="m11 21.2.5 1.3a.6.6 0 0 0 1 0l.5-1.3Z" fill="var(--lemon-edge)" />
      <Tile hue="lemon" x={8} y={1} w={8} h={15.6} r={2.4} />
      <Detail d="M8.6 5.2h6.8" width={1.2} color="var(--lemon-edge)" />
    </g>
  ),
  connect: (
    <g transform="rotate(45 12 12)">
      <Tile hue="iris" x={6.8} y={0.6} w={10.4} h={10.6} r={5.2} />
      <Tile hue="azure" x={6.8} y={12.8} w={10.4} h={10.6} r={5.2} />
      <Detail d="M12 6.2v11.6" width={4.4} color="var(--azure-edge)" />
      <Detail d="M12 6.2v11.6" width={2.2} />
    </g>
  ),
  folder: (
    <g>
      <Outlined
        hue="azure"
        d="M2 7a4 4 0 0 1 4-4h3q1.2 0 2 .9l1.7 1.9H18a4 4 0 0 1 4 4V15H2Z"
        fill="var(--azure-deep)"
      />
      <path d={box(4.2, 7.2, 15.6, 8, 1.8)} fill="#f2fcff" />
      <g className="folder-front">
        <Glass
          hue="azure"
          d="M3.8 9.2h16.4q2.5 0 2.2 2.5l-.9 6.7q-.3 2.7-3.1 2.7H5.6q-2.8 0-3.1-2.7l-.9-6.7q-.3-2.5 2.2-2.5Z"
          inner="M4.1 10.4h15.8q1.5 0 1.3 1.5l-.8 6.3q-.2 1.7-2 1.7H5.6q-1.8 0-2-1.7l-.8-6.3q-.2-1.5 1.3-1.5Z"
        />
      </g>
    </g>
  ),
  image: picture,
  webImage: (
    <g>
      {picture}
      <Ball hue="iris" x={17} y={17} r={6.2}>
        <Detail d="M12 17h10M17 12q-4 5 0 10 4-5 0-10Z" width={0.95} />
      </Ball>
    </g>
  ),
  catalog: (
    <g>
      <Tile hue="iris" x={6.6} y={1.4} w={15.4} h={13.6} r={4} />
      <g transform="translate(.6 3.7) scale(.76)">{picture}</g>
      {lens}
    </g>
  ),
  note: (
    <g>
      <Glass
        hue="lemon"
        d="M7.5 2h9a5 5 0 0 1 5 5v6.4a5 5 0 0 1-1.45 3.55l-3.6 3.6A5 5 0 0 1 12.9 22H7.5a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Z"
        inner="M7.5 3.2h9A3.8 3.8 0 0 1 20.3 7v6.4a3.8 3.8 0 0 1-1.1 2.7l-3.6 3.6a3.8 3.8 0 0 1-2.7 1.1H7.5A3.8 3.8 0 0 1 3.7 17V7a3.8 3.8 0 0 1 3.8-3.8Z"
      >
        <Detail d="M7.4 8.3h9.2M7.4 12.2h5.2" />
      </Glass>
      <Outlined hue="lemon" d="M14 21.9v-3a4.3 4.3 0 0 1 4.3-4.3h3.1" fill="var(--lemon-light)" />
    </g>
  ),
  wand: (
    <g transform="rotate(-45 12 12)">
      <path d={box(9.6, -0.8, 4.8, 25.6, 1.8)} fill="#fff" stroke="#fff" strokeWidth="3" />
      <Outlined hue="ink" d={box(9.6, -0.8, 4.8, 25.6, 1.8)} fill="url(#ink)" />
      <Outlined hue="ink" d={box(9.6, -0.8, 4.8, 6.8, 1.8)} fill="#fff" />
      <Detail d="M11.4 8.4v13.4" width={1.1} color="rgb(255 255 255 / 0.55)" />
    </g>
  ),
  rectangle: <Tile hue="iris" x={2} y={2} w={20} r={5} />,
  cursor: (
    <Glass
      hue="azure"
      d="M2.2 5.4Q0 0 5.4 2.2L20 8.3q5.2 2.1 0 4.2l-2 .8q-3.4 1.3-4.7 4.7l-.8 2q-2.1 5.2-4.2 0Z"
      inner="M3.8 6.2Q2.1 2.1 6.2 3.8l12.1 5q3.8 1.6 0 3.1l-.7.3q-3.9 1.5-5.4 5.4l-.3.7q-1.5 3.8-3.1 0Z"
    />
  ),
  web: (
    <g>
      <Ball hue="azure" x={11} y={11} r={9.6}>
        <Detail d="M2.7 11h16.6M11 2.7q-7.4 8.3 0 16.6 7.4-8.3 0-16.6Z" width={1.1} />
      </Ball>
      <g className="search-lens">{lens}</g>
    </g>
  ),
  warning: (
    <Glass
      hue="lemon"
      d="M9.7 3.2q2.3-3.4 4.6 0l8 13.8q1.8 3.9-2.3 4.2H4q-4.1-.3-2.3-4.2Z"
      inner="M10.7 4q1.3-2 2.6 0l7.9 13.5q1 2.4-1.4 2.6H4.2q-2.4-.2-1.4-2.6Z"
    >
      <Detail d="M12 8.6v4.8m0 3.4v.1" width={2.4} color="var(--lemon-edge)" />
    </Glass>
  ),
  search: (
    <g>
      <Rod hue="azure" d="m17 17 4 4" />
      <Glass hue="azure" d={box(1.2, 1.2, 17.2, 17.2, 8.6)} inner={box(2.4, 2.4, 14.8, 14.8, 7.4)} />
      <circle cx="9.8" cy="9.8" r="5.4" fill="url(#lens)" stroke="var(--azure-edge)" strokeWidth=".8" />
      <path d={box(4.4, 4.4, 10.8, 10.8, 5.4)} fill="var(--azure)" opacity=".22" clipPath="url(#slice)" />
    </g>
  ),
  sidebar: (
    <Tile hue="azure" x={1.5} y={2.75} w={21} h={18.5} r={5}>
      <path d={box(9.8, 5.5, 10, 13, 2.6)} fill="#fff" opacity=".92" />
      <Detail d="M5.4 8.2h1.6M5.4 12h1.6M5.4 15.8h1.6" width={1.5} />
    </Tile>
  ),
  moon: (
    <Glass
      hue="iris"
      d="M11.4 1.9A10.3 10.3 0 1 0 21.3 17.3Q22 15.8 20.3 15.5A10.5 10.5 0 0 1 12.7 3.5Q13.1 1.9 11.4 1.9Z"
      inner="M11.5 3.2A9.1 9.1 0 1 0 20 17 11.6 11.6 0 0 1 11.5 3.2Z"
    />
  ),
  sun: (
    <g>
      <Rod
        hue="lemon"
        d="M12 1.9v1m0 18.2v1M1.9 12h1m18.2 0h1M4.9 4.9l.7.7m12.8 12.8.7.7m-14.2 0 .7-.7M18.4 5.6l.7-.7"
        width={1.3}
      />
      <Ball hue="lemon" x={12} y={12} r={6.3} />
    </g>
  ),
  copy: (
    <g>
      <Tile hue="iris" x={1.8} y={1.8} w={14} h={16} r={4.2} />
      <Tile hue="azure" x={8.2} y={6.2} w={14} h={16} r={4.2}>
        <Detail d="M12.2 12.2h6m-6 3.7h3.8" width={1.7} />
      </Tile>
    </g>
  ),
  trash: (
    <g>
      <Detail d="M9 4.6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v.6" width={1.4} color="var(--coral-edge)" />
      <Glass
        hue="coral"
        d="M4 7.5h16l-1.2 11.3q-.3 3.2-3.5 3.2H8.7q-3.2 0-3.5-3.2Z"
        inner="M5.4 8.7h13.2l-1 9.9q-.2 2.2-2.4 2.2H8.8q-2.2 0-2.4-2.2Z"
      >
        <Detail d="M10 12.2v5M14 12.2v5" />
      </Glass>
      <Tile hue="coral" x={2} y={4.3} w={20} h={4} r={2} />
    </g>
  ),
  fit: (
    <GlassLine
      hue="azure"
      d="M3.5 8.5V6A2.5 2.5 0 0 1 6 3.5h2.5m7 0H18A2.5 2.5 0 0 1 20.5 6v2.5m0 7V18a2.5 2.5 0 0 1-2.5 2.5h-2.5m-7 0H6A2.5 2.5 0 0 1 3.5 18v-2.5"
    />
  ),
  font: <GlassLine hue="iris" d="M4.5 19.5 12 4l7.5 15.5M8 14.5h8" />,
  external: (
    <GlassLine
      hue="azure"
      d="M13.5 3.5h7v7m0-7L11.5 12.5M18.5 15v2.5a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3H9"
    />
  ),
};
