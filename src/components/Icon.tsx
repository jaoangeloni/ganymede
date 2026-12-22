import { glassIcons } from "./GlassIcons";

const line = (d: string) => (
  <path d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
);

const ICONS = {
  close: line("m6 6 12 12M18 6 6 18"),
  plus: line("M12 5v14M5 12h14"),
  minus: line("M5 12h14"),
  left: line("m15 5-7 7 7 7"),
  right: line("m9 5 7 7-7 7"),
  more: line("M4.5 12h1m6 0h1m6 0h1"),
  fit: line("M4 9V6q0-2 2-2h3m6 0h3q2 0 2 2v3m0 6v3q0 2-2 2h-3m-6 0H6q-2 0-2-2v-3"),
  font: line("m5 19 7-14 7 14M8 14h8"),
  external: line("M13 5h6v6m0-6-9 9m7 0v3q0 2-2 2H7q-2 0-2-2V9q0-2 2-2h3"),
  minimize: line("M6 18h12"),
  maximize: line("M8 5h8q3 0 3 3v8q0 3-3 3H8q-3 0-3-3V8q0-3 3-3Z"),
  ...glassIcons,
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 16 }: { name: IconName; size?: number | string }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {ICONS[name]}
    </svg>
  );
}
