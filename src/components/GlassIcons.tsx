export function IconGradients() {
  return (
    <svg aria-hidden width="0" height="0" className="pointer-events-none absolute">
      <defs>
        {["azure", "mint", "iris", "lemon", "coral"].map((hue) => (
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
        <radialGradient id="lens" cx=".64" cy=".68" r=".78">
          <stop stopColor="#ecfbff" />
          <stop offset=".62" stopColor="var(--azure-light)" />
          <stop offset="1" stopColor="var(--azure-deep)" />
        </radialGradient>
        <radialGradient id="glow" cx=".72" cy="1.1" r=".58">
          <stop stopColor="#ecfbff" />
          <stop offset=".4" stopColor="var(--azure-light)" stopOpacity=".78" />
          <stop offset="1" stopColor="var(--azure-light)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mark-planet" x1=".2" x2=".65" y2="1">
          <stop stopColor="#b4f0ff" />
          <stop offset=".38" stopColor="#4cc4ff" />
          <stop offset="1" stopColor="#0f74e0" />
        </linearGradient>
        <linearGradient id="mark-moon" x1=".2" x2=".6" y2="1">
          <stop stopColor="#fffbc2" />
          <stop offset=".45" stopColor="#ffdb45" />
          <stop offset="1" stopColor="#ff9f1a" />
        </linearGradient>
        <linearGradient id="mark-gloss" y2="1">
          <stop stopColor="#fff" stopOpacity=".85" />
          <stop offset="1" stopColor="#fff" stopOpacity=".08" />
        </linearGradient>
        <radialGradient id="mark-glow" cx=".6" cy="1.05" r=".6">
          <stop stopColor="#d9ffff" />
          <stop offset="1" stopColor="#8af0ff" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

const image = (
  <g>
    <rect
      x="1.5"
      y="2.8"
      width="21"
      height="18.4"
      rx="4"
      fill="url(#azure)"
      stroke="var(--azure-edge)"
      strokeWidth="1.2"
    />
    <circle cx="16.7" cy="8" r="2.65" fill="var(--lemon-light)" stroke="#fff" strokeWidth=".7" />
    <path d="M2 13.5 6.3 9q1-1 2.2.3L18 20.7H5.5Q2 20.7 2 17Z" fill="url(#mint)" />
    <path d="m9 20.6 7.5-8.2q1.4-1.4 2.7 0l2.8 3V17q0 3.6-3.6 3.6Z" fill="var(--mint-edge)" />
    <path d="m9 20 7.5-7.6q1.4-1.4 2.7 0l2.8 3v2.2Q21.8 20 19 20Z" fill="url(#mint)" />
    <rect x="2.45" y="3.8" width="19.1" height="16.4" rx="3.2" fill="none" stroke="url(#rim)" />
  </g>
);

function layerArrow(up: boolean, end: boolean) {
  const edge = up ? "var(--azure-edge)" : "var(--iris-edge)";
  return (
    <g transform={up ? undefined : "rotate(180 12 12)"}>
      {end && (
        <rect
          x="3"
          y=".8"
          width="18"
          height="3"
          rx="1.5"
          fill={up ? "url(#azure)" : "url(#iris)"}
          stroke={edge}
          strokeWidth="1.2"
        />
      )}
      <g transform={end ? "translate(0 4) scale(1 .83)" : undefined}>
        <path
          d="M10.6 2.8q1.4-1.4 2.8 0l8 8q1.4 1.8-.8 2H16v7q0 2-2 2h-4q-2 0-2-2v-7H3.4q-2.2-.2-.8-2Z"
          fill={up ? "url(#azure)" : "url(#iris)"}
          stroke={edge}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path d="M4.7 11.3 12 4l7.3 7.3h-4.8v9h-5v-9Z" fill="url(#glow)" stroke="url(#rim)" strokeLinejoin="round" />
      </g>
    </g>
  );
}

export const glassIcons = {
  top: layerArrow(true, true),
  raise: layerArrow(true, false),
  lower: layerArrow(false, false),
  bottom: layerArrow(false, true),
  eye: (
    <g>
      <path
        d="M1.6 13q-.8-1 0-2Q12-4.4 22.4 11q.8 1 0 2Q12 28.4 1.6 13Z"
        fill="#ecfbff"
        stroke="var(--azure-edge)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="6.6" fill="url(#azure)" stroke="var(--azure-edge)" strokeWidth="1.2" />
      <circle cx="12" cy="12" r="3.6" fill="#173c91" />
      <circle cx="10.5" cy="10" r="1.65" fill="#fff" />
    </g>
  ),
  pencil: (
    <g transform="rotate(42 12 12)" strokeLinejoin="round">
      <path
        d="M8 16V3q0-2 2-2h4q2 0 2 2v13l-4 8Z"
        fill="var(--lemon-light)"
        stroke="var(--lemon-edge)"
        strokeWidth="1.2"
      />
      <path d="M8 6h8v10H8Z" fill="url(#lemon)" stroke="var(--lemon-edge)" strokeWidth="1.2" />
      <path d="M8 5V3q0-2 2-2h4q2 0 2 2v2Z" fill="url(#coral)" stroke="var(--coral-edge)" strokeWidth="1.2" />
      <path d="M10 7v8" stroke="var(--lemon-light)" strokeWidth="1.6" />
      <path d="m10 20 2 4 2-4Z" fill="#173c91" />
    </g>
  ),
  connect: (
    <g transform="rotate(45 12 12)" strokeLinecap="round">
      <rect
        x="7"
        y=".5"
        width="10"
        height="10.5"
        rx="5"
        fill="url(#mint)"
        stroke="var(--mint-edge)"
        strokeWidth="1.2"
      />
      <rect
        x="7"
        y="13"
        width="10"
        height="10.5"
        rx="5"
        fill="url(#azure)"
        stroke="var(--azure-edge)"
        strokeWidth="1.2"
      />
      <path d="M12 6v12" stroke="#173c91" strokeWidth="4" />
      <path d="M12 6v12" stroke="#ecfbff" strokeWidth="2" />
    </g>
  ),
  folder: (
    <g>
      <path
        d="M2 6a3 3 0 0 1 3-3h4q1 0 2 1l1.8 1.8H19a3 3 0 0 1 3 3L21 15H3L2 9Z"
        fill="url(#azure)"
        stroke="var(--azure-edge)"
        strokeWidth="1.2"
      />
      <rect x="4" y="7" width="16" height="9" rx="1.6" fill="#ecfbff" />
      <g className="folder-front">
        <path
          d="M3.8 9h16.4q2.5 0 2.2 2.6l-1 7.1q-.3 2.3-2.9 2.3h-13q-2.6 0-2.9-2.3l-1-7.1Q1.3 9 3.8 9Z"
          fill="url(#azure)"
          stroke="var(--azure-edge)"
          strokeWidth="1.2"
        />
        <path
          d="M3.1 14.2 2.8 12q-.3-1.8 1.4-1.8h15.6q1.7 0 1.4 1.8l-.8 6.1"
          fill="none"
          stroke="url(#rim)"
          strokeLinecap="round"
        />
        <path d="M3.7 15h16.6l-.4 3q-.3 2-2.5 2h-11q-2.2 0-2.4-2Z" fill="url(#glow)" />
        <path d="M3.7 18q.3 1.8 2.5 1.8h10.5" fill="none" stroke="var(--azure-light)" strokeLinecap="round" />
      </g>
    </g>
  ),
  image,
  webImage: (
    <g>
      {image}
      <circle cx="16.8" cy="16.8" r="6.6" fill="var(--azure-deep)" stroke="#fff" strokeWidth="1.2" />
      <path d="M10.8 16.8h12M16.8 10.8q-5 6 0 12 5-6 0-12Z" fill="none" stroke="var(--azure-light)" strokeWidth=".9" />
    </g>
  ),
  catalog: (
    <g>
      <rect
        x="4"
        y="1.8"
        width="16"
        height="13"
        rx="3"
        fill="url(#iris)"
        stroke="var(--iris-edge)"
        strokeWidth="1.2"
        transform="rotate(-8 12 8)"
      />
      <g transform="translate(18.8 2.3) scale(-.79 .79)">{image}</g>
      <path d="m17.8 17.4 4 4.2" stroke="var(--iris-edge)" strokeWidth="1.2" strokeLinecap="round" />
      <path d="m17.8 17.4 4 4.2" stroke="url(#iris)" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="14.5" cy="14.4" r="5.2" fill="url(#azure)" stroke="var(--lemon-edge)" strokeWidth="1.2" />
      <circle cx="14.5" cy="14.4" r="4.3" fill="url(#lens)" stroke="url(#lemon)" strokeWidth="1.85" />
      <path d="M12.5 14q.35-1.6 2-1.8" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" fill="none" />
    </g>
  ),
  note: (
    <g>
      <path
        d="M6 2h12a3.5 3.5 0 0 1 3.5 3.5v8.1q0 2-1.4 3.4l-3.6 3.6Q15.1 22 13.1 22H6a3.5 3.5 0 0 1-3.5-3.5v-13A3.5 3.5 0 0 1 6 2Z"
        fill="url(#lemon)"
        stroke="var(--lemon-edge)"
        strokeWidth="1.2"
      />
      <path d="M4 16V6q0-2.5 2.5-2.5h11q2.5 0 2.5 2.5v5" fill="none" stroke="url(#rim)" />
      <path d="M4 17q0 3.5 3 3.5h5.5" stroke="var(--lemon-light)" strokeLinecap="round" fill="none" />
      <path d="M7 8h10M7 12h6" stroke="var(--lemon-edge)" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M14.1 21.8v-3.9q0-3.3 3.3-3.3h3.9q-.3 1.3-1.2 2.4l-3.6 3.6q-1.1 1-2.4 1.2Z"
        fill="var(--lemon-light)"
        stroke="var(--lemon-edge)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </g>
  ),
  rectangle: (
    <g>
      <rect x="2" y="2" width="20" height="20" rx="5" fill="url(#iris)" stroke="var(--iris-edge)" strokeWidth="1.2" />
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="4" fill="url(#glow)" stroke="url(#rim)" />
      <path d="M4 14V7q0-3 3-3h10q3 0 3 2Z" fill="#fff" opacity=".29" />
    </g>
  ),
  cursor: (
    <g>
      <path
        d="M2.2 5.4Q0 0 5.4 2.2L20 8.3q5.2 2.1 0 4.2l-2 .8q-3.4 1.3-4.7 4.7l-.8 2q-2.1 5.2-4.2 0Z"
        fill="url(#azure)"
        stroke="var(--azure-edge)"
        strokeWidth="1.2"
      />
      <path
        d="M3.8 6.2Q2.1 2.1 6.2 3.8l12.1 5q3.8 1.6 0 3.1l-.7.3q-3.9 1.5-5.4 5.4l-.3.7q-1.5 3.8-3.1 0Z"
        fill="none"
        stroke="url(#rim)"
      />
    </g>
  ),
  web: (
    <g>
      <circle cx="11" cy="11" r="9.6" fill="url(#azure)" stroke="var(--azure-edge)" strokeWidth="1.2" />
      <path
        d="M4.2 6.2Q7 2.6 10.6 2.4q1.8 1.6-.4 3-.4 1.8-2.4 1.6-.2 2-2 1.8-1.8.8-1.4 2.6Q2.6 9 4.2 6.2ZM13 7.4q2.6-1.6 5-.4 2.2 3.6 1 7.4-2.4.4-2.6-2-3 .2-3.6-1.6-.8-2 .2-3.4ZM6.4 13q2.4-.4 4 1.2 1.4 1.8-.4 3.2-.6 2-2 1.8Q4.8 16.4 6.4 13Z"
        fill="url(#mint)"
      />
      <circle cx="11" cy="11" r="8.5" fill="none" stroke="url(#rim)" />
      <g className="search-lens">
        <g>
          <path d="m19 19 3 3" stroke="var(--lemon-edge)" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="16.6" cy="16.6" r="4.2" fill="url(#lens)" stroke="var(--lemon-edge)" strokeWidth="3" />
          <circle cx="16.6" cy="16.6" r="4.2" fill="none" stroke="url(#lemon)" strokeWidth="1.6" />
          <path d="m19.8 19.8 2.2 2.2" stroke="url(#lemon)" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      </g>
    </g>
  ),
  check: (
    <g>
      <circle cx="12" cy="12" r="10" fill="url(#mint)" stroke="var(--mint-edge)" strokeWidth="1.2" />
      <circle cx="12" cy="12" r="8.9" fill="none" stroke="url(#rim)" />
      <path
        d="m7.4 12.4 3.2 3.2 6-6.4"
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  ),
  warning: (
    <g strokeLinejoin="round">
      <path
        d="M9.7 3.2q2.3-3.4 4.6 0l8 13.8q1.8 3.9-2.3 4.2H4q-4.1-.3-2.3-4.2Z"
        fill="url(#lemon)"
        stroke="var(--lemon-edge)"
        strokeWidth="1.2"
      />
      <path d="M10.7 4q1.3-2 2.6 0l7.9 13.5q1 2.4-1.4 2.6H4.2q-2.4-.2-1.4-2.6Z" fill="none" stroke="url(#rim)" />
      <path d="M12 8.2v5.2m0 3.6v.1" stroke="#173c91" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  ),
  search: (
    <g>
      <path d="m16.7 16.7 4.2 4.2" stroke="var(--azure-edge)" strokeWidth="1.2" strokeLinecap="round" />
      <path d="m16.7 16.7 4.2 4.2" stroke="url(#azure)" strokeWidth="3.1" strokeLinecap="round" />
      <circle cx="9.8" cy="9.8" r="8.25" fill="url(#lens)" stroke="var(--azure-edge)" strokeWidth="1.2" />
      <circle cx="9.8" cy="9.8" r="6.9" fill="none" stroke="url(#rim)" />
      <path d="M5.6 9a4.5 4.5 0 0 1 3.7-3.6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </g>
  ),
  sidebar: (
    <g>
      <rect
        x="1.5"
        y="3"
        width="21"
        height="18"
        rx="4"
        fill="url(#azure)"
        stroke="var(--azure-edge)"
        strokeWidth="1.2"
      />
      <path d="M10 5h8.5q2 0 2 2v10q0 2-2 2H10Z" fill="#ecfbff" />
      <rect x="2.8" y="4.3" width="18.4" height="15.4" rx="3" fill="none" stroke="url(#rim)" />
      <path d="M5 8h2m-2 4h2m-2 4h2" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  ),
  moon: (
    <g strokeLinejoin="round">
      <path
        d="M11.4 1.9A10.3 10.3 0 1 0 21.3 17.3Q22.0 15.8 20.3 15.5A10.5 10.5 0 0 1 12.7 3.5Q13.1 1.9 11.4 1.9Z"
        fill="url(#iris)"
        stroke="var(--iris-edge)"
        strokeWidth="1.2"
      />
      <path d="M11.5 3.2A9.1 9.1 0 1 0 20 17 11.6 11.6 0 0 1 11.5 3.2Z" fill="url(#glow)" stroke="url(#rim)" />
    </g>
  ),
  sun: (
    <g>
      <path
        d="M12 1.4v2.2m0 16.8v2.2M1.4 12h2.2m16.8 0h2.2M4.5 4.5 6 6m12 12 1.5 1.5m-15 0L6 18M18 6l1.5-1.5"
        stroke="url(#lemon)"
        strokeLinecap="round"
        strokeWidth="2.3"
      />
      <circle cx="12" cy="12" r="6.1" fill="url(#lemon)" stroke="var(--lemon-edge)" strokeWidth="1.2" />
      <circle cx="12" cy="12" r="4.85" fill="none" stroke="url(#rim)" />
    </g>
  ),
  copy: (
    <g>
      <rect x="2" y="2" width="14" height="16" rx="3.2" fill="url(#iris)" stroke="var(--iris-edge)" strokeWidth="1.2" />
      <rect x="3.25" y="3.25" width="11.5" height="13.5" rx="2" fill="none" stroke="url(#rim)" />
      <rect
        x="8"
        y="6"
        width="14"
        height="16"
        rx="3.2"
        fill="url(#azure)"
        stroke="var(--azure-edge)"
        strokeWidth="1.2"
      />
      <rect x="9.25" y="7.25" width="11.5" height="13.5" rx="2" fill="url(#glow)" stroke="url(#rim)" />
      <path d="M12 12h6m-6 3.5h4" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </g>
  ),
  trash: (
    <g strokeLinejoin="round">
      <path
        d="M4 7h16l-1.2 12q-.3 3-3.3 3h-7q-3 0-3.3-3Z"
        fill="url(#coral)"
        stroke="var(--coral-edge)"
        strokeWidth="1.2"
      />
      <path d="M5.5 8.5h13l-1 10q-.2 2-2.2 2H8.7q-2 0-2.2-2Z" fill="none" stroke="url(#rim)" />
      <path d="M10 11.5v6m4-6v6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="8.5" y="1.5" width="7" height="5" rx="2" fill="none" stroke="var(--coral-edge)" strokeWidth="1.2" />
      <rect
        x="2"
        y="4.3"
        width="20"
        height="4"
        rx="2"
        fill="url(#coral)"
        stroke="var(--coral-edge)"
        strokeWidth="1.2"
      />
      <path d="M4.5 5.6h15" stroke="#fff" strokeLinecap="round" />
    </g>
  ),
};
