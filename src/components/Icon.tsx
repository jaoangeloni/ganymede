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
