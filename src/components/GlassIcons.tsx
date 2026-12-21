export function IconGradients() {
  return (
    <svg aria-hidden width="0" height="0" className="pointer-events-none absolute">
      <defs>
        <linearGradient id="azure" x1=".2" x2=".65" y2="1">
          <stop stopColor="#93faff" />
          <stop offset=".32" stopColor="#32caff" />
          <stop offset=".8" stopColor="#1185f4" />
          <stop offset="1" stopColor="#345cd7" />
        </linearGradient>
        <linearGradient id="rim" x2=".25" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".48" stopColor="#fff" stopOpacity=".26" />
          <stop offset="1" stopColor="#a5fcff" stopOpacity=".84" />
        </linearGradient>
        <linearGradient id="edge" x2=".45" y2="1">
          <stop stopColor="#009ddc" />
          <stop offset=".8" stopColor="#1350bd" />
          <stop offset="1" stopColor="#287cca" />
        </linearGradient>
        <linearGradient id="mint" x1=".2" x2=".6" y2="1">
          <stop stopColor="#bcff84" />
          <stop offset=".43" stopColor="#4ae4a1" />
          <stop offset="1" stopColor="#009b9c" />
        </linearGradient>
        <linearGradient id="iris" x1=".3" x2=".7" y2="1">
          <stop stopColor="#70f6ff" />
          <stop offset=".58" stopColor="#748cff" />
          <stop offset="1" stopColor="#9b4be5" />
        </linearGradient>
        <linearGradient id="lemon" x1=".25" x2=".55" y2="1">
          <stop stopColor="#fffeb0" />
          <stop offset=".43" stopColor="#ffdd42" />
          <stop offset="1" stopColor="#ff9f14" />
        </linearGradient>
        <linearGradient id="coral" x1=".3" x2=".55" y2="1">
          <stop stopColor="#ffb39f" />
          <stop offset=".48" stopColor="#ff6969" />
          <stop offset="1" stopColor="#da2860" />
        </linearGradient>
        <radialGradient id="lens" cx=".64" cy=".68" r=".78">
          <stop stopColor="#e8ffff" stopOpacity=".7" />
          <stop offset=".62" stopColor="#54dcff" stopOpacity=".6" />
          <stop offset="1" stopColor="#2381ef" />
        </radialGradient>
        <radialGradient id="glow" cx=".72" cy="1.1" r=".58">
          <stop stopColor="#eeffff" />
          <stop offset=".4" stopColor="#6cffff" stopOpacity=".78" />
          <stop offset="1" stopColor="#59eaff" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

const image = (
  <g>
    <rect x="1.5" y="2.8" width="21" height="18.4" rx="4" fill="url(#azure)" stroke="url(#edge)" />
    <circle cx="16.7" cy="8" r="2.65" fill="#fff495" stroke="#fff" strokeWidth=".7" />
    <path d="M2 13.5 6.3 9q1-1 2.2.3L18 20.7H5.5Q2 20.7 2 17Z" fill="url(#mint)" />
    <path d="m9 20.6 7.5-8.2q1.4-1.4 2.7 0l2.8 3V17q0 3.6-3.6 3.6Z" fill="#007f9d" />
    <path d="m9 20 7.5-7.6q1.4-1.4 2.7 0l2.8 3v2.2Q21.8 20 19 20Z" fill="url(#mint)" />
    <rect x="2.45" y="3.8" width="19.1" height="16.4" rx="3.2" fill="none" stroke="url(#rim)" strokeWidth=".95" />
  </g>
);

function layerArrow(up: boolean, end: boolean) {
  const edge = up ? "#155abb" : "#6944bc";
  return (
    <g transform={up ? undefined : "rotate(180 12 12)"}>
      {end && <rect x="3" y="1.2" width="18" height="2.6" rx="1.3" fill="currentColor" />}
      <g transform={end ? "translate(0 4) scale(1 .83)" : undefined}>
        <path
          d="M10.6 2.8q1.4-1.4 2.8 0l8 8q1.4 1.8-.8 2H16v7q0 2-2 2h-4q-2 0-2-2v-7H3.4q-2.2-.2-.8-2Z"
          fill={up ? "url(#azure)" : "url(#iris)"}
          stroke={edge}
          strokeWidth="1.25"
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
        d="M1 12Q12 -5 23 12 12 29 1 12Z"
        fill="#eafaff"
        stroke="url(#edge)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="6.6" fill="url(#azure)" stroke="url(#edge)" />
      <circle cx="12" cy="12" r="3.6" fill="#173c91" />
      <circle cx="10.5" cy="10" r="1.65" fill="white" />
    </g>
  ),
  pencil: (
    <g transform="rotate(42 12 12)" strokeLinejoin="round">
      <path d="M8 16V3q0-2 2-2h4q2 0 2 2v13l-4 8Z" fill="#fff6d5" stroke="#a86510" />
      <path d="M8 6h8v10H8Z" fill="url(#lemon)" stroke="#c87710" />
      <path d="M8 5V3q0-2 2-2h4q2 0 2 2v2Z" fill="url(#coral)" stroke="#b42453" />
      <path d="M10 7v8" stroke="#fff9b3" strokeWidth="1.6" />
      <path d="m10 20 2 4 2-4Z" fill="#304377" />
    </g>
  ),
  connect: (
    <g transform="rotate(45 12 12)" strokeLinecap="round">
      <rect x="7" y=".5" width="10" height="10.5" rx="5" fill="url(#mint)" stroke="#007879" />
      <rect x="7" y="13" width="10" height="10.5" rx="5" fill="url(#azure)" stroke="url(#edge)" />
      <path d="M12 6v12" stroke="#293b88" strokeWidth="4" />
      <path d="M12 6v12" stroke="#e5fcff" strokeWidth="2" />
    </g>
  ),
  folder: (
    <g>
      <path
        d="M2 6a3 3 0 0 1 3-3h4q1 0 2 1l1.8 1.8H19a3 3 0 0 1 3 3L21 15H3L2 9Z"
        fill="url(#azure)"
        stroke="url(#edge)"
      />
      <rect x="4" y="7" width="16" height="9" rx="1.6" fill="#f7ffff" />

      <path
        d="M3.8 9h16.4q2.5 0 2.2 2.6l-1 7.1q-.3 2.3-2.9 2.3h-13q-2.6 0-2.9-2.3l-1-7.1Q1.3 9 3.8 9Z"
        fill="url(#azure)"
        stroke="url(#edge)"
      />
      <path
        d="M3.1 14.2 2.8 12q-.3-1.8 1.4-1.8h15.6q1.7 0 1.4 1.8l-.8 6.1"
        fill="none"
        stroke="url(#rim)"
        strokeLinecap="round"
      />
      <path d="M3.7 15h16.6l-.4 3q-.3 2-2.5 2h-11q-2.2 0-2.4-2Z" fill="url(#glow)" />
      <path d="M3.7 18q.3 1.8 2.5 1.8h10.5" fill="none" stroke="#73eaff" strokeLinecap="round" />
    </g>
  ),
  image,
  catalog: (
    <g>
      <rect
        x="4"
        y="1.8"
        width="16"
        height="13"
        rx="3"
        fill="url(#iris)"
        stroke="#5b45c0"
        transform="rotate(-8 12 8)"
      />
      <g transform="translate(18.8 2.3) scale(-.79 .79)">{image}</g>
      <path d="m17.8 17.4 4 4.2" stroke="#283b93" strokeWidth="4" strokeLinecap="round" />
      <path d="m17.8 17.4 4 4.2" stroke="url(#iris)" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="14.5" cy="14.4" r="5.2" fill="url(#azure)" stroke="#79470a" strokeWidth="1.3" />
      <circle cx="14.5" cy="14.4" r="4.3" fill="url(#lens)" stroke="url(#lemon)" strokeWidth="1.85" />
      <path d="M12.5 14q.35-1.6 2-1.8" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" fill="none" />
    </g>
  ),
  note: (
    <g>
      <path
        d="M6 2h12a3.5 3.5 0 0 1 3.5 3.5V15l-7 7H6a3.5 3.5 0 0 1-3.5-3.5v-13A3.5 3.5 0 0 1 6 2Z"
        fill="url(#lemon)"
        stroke="#b86b09"
      />
      <path d="M4 16V6q0-2.5 2.5-2.5h11q2.5 0 2.5 2.5v5" fill="none" stroke="url(#rim)" strokeWidth="1.4" />
      <path d="M4 17q0 3.5 3 3.5h5.5" stroke="#ffed86" strokeLinecap="round" fill="none" />
      <path d="M7 8h10M7 12h6" stroke="#a85500" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M14.5 21.5v-4q0-3 3-3h4Z" fill="#fffacf" stroke="#d77c00" strokeLinejoin="round" />
    </g>
  ),
  rectangle: (
    <g>
      <rect x="2" y="2" width="20" height="20" rx="5" fill="url(#iris)" stroke="#5a4ac9" strokeWidth="1.2" />
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="4" fill="url(#glow)" stroke="url(#rim)" strokeWidth="1.1" />
      <path d="M4 14V7q0-3 3-3h10q3 0 3 2Z" fill="#fff" opacity=".29" />
    </g>
  ),
  cursor: (
    <g>
      <path
        d="M3.1 3.3Q2.6 1.5 4.4 2.1l16.7 7.6q1.9 1-.2 1.7l-6.3 2.1 4.5 5.2-3.3 2.9-4.6-5.3-3.1 5.3q-1.1 1.8-1.5-.4Z"
        fill="url(#azure)"
        stroke="#0a469e"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="m7.5 19-3-15.2 14.2 6.5-5.7 1.9"
        fill="none"
        stroke="url(#rim)"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </g>
  ),
  search: (
    <g>
      <path d="m16.7 16.7 4.2 4.2" stroke="#1747a4" strokeWidth="4.7" strokeLinecap="round" />
      <path d="m16.7 16.7 4.2 4.2" stroke="url(#azure)" strokeWidth="3.1" strokeLinecap="round" />
      <circle cx="9.8" cy="9.8" r="8.25" fill="url(#lens)" stroke="url(#edge)" strokeWidth="1.8" />
      <circle cx="9.8" cy="9.8" r="6.9" fill="none" stroke="url(#rim)" strokeWidth="1.2" />
      <path d="M5.6 9a4.5 4.5 0 0 1 3.7-3.6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </g>
  ),
  sidebar: (
    <g>
      <rect x="1.5" y="3" width="21" height="18" rx="4" fill="url(#azure)" stroke="url(#edge)" strokeWidth="1.3" />
      <path d="M10 5h8.5q2 0 2 2v10q0 2-2 2H10Z" fill="#e2fbff" />
      <rect x="2.8" y="4.3" width="18.4" height="15.4" rx="3" fill="none" stroke="url(#rim)" />
      <path d="M5 8h2m-2 4h2m-2 4h2" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  ),
  moon: (
    <g strokeLinejoin="round">
      <path
        d="M13.1 1.9A10.3 10.3 0 1 0 22 15.8 10.5 10.5 0 0 1 13.1 1.9Z"
        fill="url(#iris)"
        stroke="#4351ba"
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
      <circle cx="12" cy="12" r="6.1" fill="url(#lemon)" stroke="#ed8c14" />
      <circle cx="12" cy="12" r="4.85" fill="none" stroke="url(#rim)" />
    </g>
  ),
  copy: (
    <g>
      <rect x="2" y="2" width="14" height="16" rx="3.2" fill="url(#iris)" stroke="#5446be" />
      <rect x="3.25" y="3.25" width="11.5" height="13.5" rx="2" fill="none" stroke="url(#rim)" />
      <rect x="8" y="6" width="14" height="16" rx="3.2" fill="url(#azure)" stroke="url(#edge)" />
      <rect x="9.25" y="7.25" width="11.5" height="13.5" rx="2" fill="url(#glow)" stroke="url(#rim)" />
      <path d="M12 12h6m-6 3.5h4" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </g>
  ),
  trash: (
    <g strokeLinejoin="round">
      <path d="M4 7h16l-1.2 12q-.3 3-3.3 3h-7q-3 0-3.3-3Z" fill="url(#coral)" stroke="#b42453" />
      <path d="M5.5 8.5h13l-1 10q-.2 2-2.2 2H8.7q-2 0-2.2-2Z" fill="none" stroke="url(#rim)" />
      <path d="M10 11.5v6m4-6v6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="8.5" y="1.5" width="7" height="5" rx="2" fill="none" stroke="#dc3562" strokeWidth="1.8" />
      <rect x="2" y="4.3" width="20" height="4" rx="2" fill="url(#coral)" stroke="#ba2252" />
      <path d="M4.5 5.6h15" stroke="#ffe4d8" strokeLinecap="round" />
    </g>
  ),
};
