type Source = "bing" | "local" | "url";

export interface Reference {
  id: string;
  source: Source;
  imageUrl: string;
  thumbUrl: string;
  sourceUrl: string;
  width: number;
  height: number;
  author?: string;
  title?: string;
  alt?: string;
  animated?: boolean;
}

export interface Pin {
  refId: string;
  x: number;
  y: number;
  w: number;
  angle?: number;
}

export interface BoardNote {
  id: string;
  x: number;
  y: number;
  w: number;
  text: string;
  title?: string;
  fontSize?: number;
  angle?: number;
}

export interface BoardShape {
  color?: "yellow" | "green" | "red" | "gray";
  outline?: boolean;
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Side = "top" | "right" | "bottom" | "left";

export interface BoardLink {
  fromSide?: Side;
  toSide?: Side;
  id: string;
  from: string;
  to: string;
}

export interface BoardFolder {
  id: string;
  name: string;
  itemIds: string[];
}

interface Board {
  viewport: Viewport;
  pins: Pin[];
  notes?: BoardNote[];
  shapes?: BoardShape[];
  links?: BoardLink[];
  order?: string[];
  folders?: BoardFolder[];
}

export interface Space {
  id: string;
  name: string;
  board: Board;
}

export interface Library {
  refs: Record<string, Reference>;
  spaces: Space[];
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Viewport {
  x: number;
  y: number;
  scale: number;
}
