const PATHS = {
  down: "M6 9l6 6 6-6",
  enter: "M19 5v8H5m5-5l-5 5 5 5",
  check: "M5 12.5l4.5 4.5L19 7.5",
  minus: "M6 12h12",
  maximize: "M5.5 5.5h13v13h-13z",
  close: "M6 6l12 12M18 6L6 18",
  external: "M8 16l8-8M9.5 8H16v6.5",
  plus: "M12 5v14M5 12h14",
  more: "M6.5 12a1 1 0 11-2 0 1 1 0 012 0zM13 12a1 1 0 11-2 0 1 1 0 012 0zM19.5 12a1 1 0 11-2 0 1 1 0 012 0z",
  sidebar: "M4 5h16v14H4zM10 5v14",
  rectangle: "M7 6.5h10A1.5 1.5 0 0118.5 8v8a1.5 1.5 0 01-1.5 1.5H7A1.5 1.5 0 015.5 16V8A1.5 1.5 0 017 6.5z",
  raise: "M12 18V7M7.5 11.5L12 7l4.5 4.5",
  lower: "M12 6v11M7.5 12.5L12 17l4.5-4.5",
  top: "M6 5h12M12 19V9.5M7.5 14L12 9.5l4.5 4.5",
  bottom: "M6 19h12M12 5v9.5M7.5 10l4.5 4.5 4.5-4.5",
  cursor: "M5.5 4 19 13l-6.25 1 2.5 5.5-2.5 1.25-2.5-5.5-4.75 4.25z",
  fit: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M9 12h6M12 9v6",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  folder: "M3.5 6.5a1 1 0 011-1h5l2 2.5h8a1 1 0 011 1v9a1 1 0 01-1 1h-15a1 1 0 01-1-1z",
  image: "M4 5h16v14H4zM4 16l5-5 5 5M13 15l2.5-2.5L20 17M14.5 9a1.5 1.5 0 103 0 1.5 1.5 0 10-3 0",
  connect: "M4 17h5c4 0 2-10 6-10h5m-4-4 4 4-4 4",
  search: "M4 10.5a6.5 6.5 0 1013 0 6.5 6.5 0 10-13 0M15.5 15.5L20 20",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM9.5 12a2.5 2.5 0 105 0 2.5 2.5 0 10-5 0",
  copy: "M9 9h10.5v10.5H9zM15 9V4.5H4.5V15H9",
  pencil: "M4.5 19.5l1-4L16 5l3 3L8.5 18.5zM14 7l3 3",
  trash: "M4.5 7h15M10 7V4.5h4V7M6.5 7l.9 12.5h9.2l.9-12.5M10 11v5M14 11v5",
};

export type IconName = keyof typeof PATHS | "note";

const DUOTONE: Partial<Record<keyof typeof PATHS, readonly [string, string?, string?]>> = {
  sidebar: [
    "M5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9A2.5 2.5 0 0 1 5.5 5Z",
    "M5.5 5H10v14H5.5A2.5 2.5 0 0 1 3 16.5v-9A2.5 2.5 0 0 1 5.5 5ZM14 8h3a1 1 0 1 1 0 2h-3a1 1 0 0 1 0-2Zm0 4h3a1 1 0 1 1 0 2h-3a1 1 0 0 1 0-2Z",
  ],
  image: [
    "M6.5 4h11A3.5 3.5 0 0 1 21 7.5v9a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 16.5v-9A3.5 3.5 0 0 1 6.5 4Z",
    "M3 16l5.2-5.1a1.4 1.4 0 0 1 2 0l3.3 3.5 1.7-1.8a1.4 1.4 0 0 1 2 0L21 16.5a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 16.5Z",
    "M19 8.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  ],
  rectangle: [
    "M6 5h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z",
    "M6 5h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm0 2v10h12V7z",
  ],
  folder: [
    "M5.5 4.5h3.6a2.5 2.5 0 0 1 1.77.73l1.77 1.77h5.86A2.5 2.5 0 0 1 21 9.5v7A3.5 3.5 0 0 1 17.5 20h-11A3.5 3.5 0 0 1 3 16.5V7a2.5 2.5 0 0 1 2.5-2.5Z",
    "M5.5 10h13a2.5 2.5 0 0 1 2.5 2.5v4a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 16.5v-4A2.5 2.5 0 0 1 5.5 10Z",
    "M5 9V7a.75.75 0 0 1 .75-.75h3.1a.75.75 0 0 1 .53.22L11.9 9Z",
  ],
  more: ["M5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"],
};

export function Icon({ name, size = 16, variant }: { name: IconName; size?: number | string; variant?: "duotone" }) {
  if (name === "note") {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
        <path
          d="M7 3h10a3 3 0 0 1 3 3v8.25a3 3 0 0 1-.88 2.12l-3.75 3.75a3 3 0 0 1-2.12.88H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z"
          fill="var(--note-paper)"
          stroke="var(--note-ink)"
          strokeWidth={1.4}
        />
        <path
          d="M8.5 7.5h7a1 1 0 1 1 0 2h-7a1 1 0 1 1 0-2Zm0 4h4a1 1 0 1 1 0 2h-4a1 1 0 1 1 0-2Z"
          fill="var(--note-ink)"
        />
        <path
          d="M13.75 20.55V17a2.5 2.5 0 0 1 2.5-2.5h3.3a2.6 2.6 0 0 1-.65 1.55l-3.85 3.85a2.5 2.5 0 0 1-1.3.65Z"
          fill="var(--note)"
          stroke="var(--note-ink)"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  const solid = variant === "duotone" ? DUOTONE[name] : undefined;
  if (solid) {
    const [body, detail, accent] = solid;
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" fillRule="evenodd" aria-hidden>
        <path d={body} opacity={detail ? 0.42 : undefined} />
        {detail && <path d={detail} />}
        {accent && (
          <path d={accent} fill="var(--icon-accent, currentColor)" stroke="currentColor" strokeLinejoin="round" />
        )}
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {name === "cursor" && variant === "duotone" ? (
        <path d={PATHS.cursor} fill="currentColor" fillOpacity={0.42} />
      ) : (
        <path d={PATHS[name]} />
      )}
    </svg>
  );
}

export function SearchIcon({ className = "" }: { className?: string }) {
  return (
    <span className={`search-icon ${className}`}>
      <Icon name="search" size={15} />
    </span>
  );
}
