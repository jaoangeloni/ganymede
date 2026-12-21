import type { Point, Reference, Space, Viewport } from "../../types";
import { zoomAt } from "../board/camera";

export const GALLERY_ZOOM = { min: 0.68, max: 1.65 };

export interface GalleryPrint {
  reference: Reference;
  project: Space;
}

export interface GalleryTile {
  key: string;
  print: GalleryPrint;
  x: number;
  y: number;
  width: number;
  height: number;
  tilt: number;
  depth: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const wrap = (value: number, length: number) => ((value % length) + length) % length;

export function galleryPrints(spaces: Space[], refs: Record<string, Reference>): GalleryPrint[] {
  const projects = [...spaces].reverse().map((project) =>
    [...project.board.pins].reverse().flatMap(({ refId }) => {
      const reference = refs[refId];
      return reference ? [{ reference, project }] : [];
    }),
  );
  const previews = projects.flatMap(([cover, other]) => other ?? cover ?? []);
  const prints = new Map<string, GalleryPrint>();
  for (const print of [...previews, ...projects.flat()]) {
    const key = print.reference.imageUrl || print.reference.id;
    if (!prints.has(key)) prints.set(key, print);
  }
  return [...prints.values()];
}

export function zoomGallery(view: Viewport, point: Point, factor: number): Viewport {
  return zoomAt(view, point, clamp(view.scale * factor, GALLERY_ZOOM.min, GALLERY_ZOOM.max));
}

export function galleryTiles(
  prints: GalleryPrint[],
  { width, height }: { width: number; height: number },
  view: Viewport,
  time: number,
): GalleryTile[] {
  if (!width || !height || !prints.length) return [];
  const columns = Math.min(
    prints.length,
    clamp(Math.round(width / 78), 5, 14),
    Math.ceil(Math.sqrt((prints.length * width) / height)),
  );
  const targetRows = clamp(Math.round(height / 55), 4, 6);
  const columnsAtMin = Math.ceil(columns / GALLERY_ZOOM.min);
  const rowsAtMin = Math.ceil(targetRows / GALLERY_ZOOM.min);
  const wideScene = prints.length >= columnsAtMin * rowsAtMin;
  const sceneRows = Math.ceil(prints.length / (wideScene ? columnsAtMin : columns));
  const rowLength = Math.floor(prints.length / sceneRows);
  const extra = prints.length % sceneRows;
  const rows = Math.min(targetRows, sceneRows);
  const pitchY = (height / rows) * view.scale;
  const offsetY = view.y + time * 2 * view.scale;
  const firstRow = Math.floor(-offsetY / pitchY) - 1;
  const lastRow = Math.ceil((height - offsetY) / pitchY);
  const repeat = prints.length >= 24 && view.scale < 1 && !wideScene;
  const tiles = new Map<number, { tile: GalleryTile; distance: number }>();
  const repeatedTiles: GalleryTile[] = [];

  // Scale the grid with the camera and refill the viewport at every pan or zoom level.
  for (let row = firstRow; row <= lastRow; row++) {
    const sceneRow = wrap(row, sceneRows);
    const sceneColumns = rowLength + Number(sceneRow < extra);
    const firstPrint = sceneRow * rowLength + Math.min(sceneRow, extra);
    const pitchX = (width / Math.min(columns, sceneColumns)) * view.scale;
    const offsetX = view.x + time * (5 + (sceneRow % 3) * 3) * view.scale + ((sceneRow % 2) * pitchX) / 2;
    const firstColumn = Math.floor(-offsetX / pitchX) - 1;
    const lastColumn = Math.ceil((width - offsetX) / pitchX);
    for (let column = firstColumn; column <= lastColumn; column++) {
      const index = firstPrint + wrap(column, sceneColumns);
      const print = prints[index];
      const phase = wrap(column * 7 + row * 11, 17) / 17;
      const depth = (1 + Math.cos(phase * 2 * Math.PI)) / 2;
      const ratio = clamp(print.reference.width / print.reference.height || 1, 0.9, 1.65);
      const size = Math.min(pitchX * 0.95, pitchY * 0.95 * ratio, 144 * view.scale) * (0.83 + 0.22 * depth);
      const x = (column + 0.5 + (wrap(index * 13, 11) - 5) * 0.022) * pitchX + offsetX;
      const y =
        (row + 0.5 + (wrap(index * 19, 13) - 6) * 0.016) * pitchY +
        offsetY +
        Math.sin(time * 0.9 + phase * 2 * Math.PI) * 1.2;
      const tile = {
        key: `${row}:${column}:${print.project.id}:${print.reference.id}`,
        print,
        x,
        y,
        width: size,
        height: size / ratio,
        tilt: wrap(index * 7, 9) - 4,
        depth,
      };
      if (x + size / 2 < 0 || x - size / 2 > width || y + tile.height / 2 < 0 || y - tile.height / 2 > height) continue;
      if (repeat) {
        repeatedTiles.push(tile);
        continue;
      }
      const distance = Math.hypot(x / width - 0.5, y / height - 0.5);
      if (distance < (tiles.get(index)?.distance ?? Infinity)) tiles.set(index, { tile, distance });
    }
  }

  return repeat ? repeatedTiles : [...tiles.values()].map(({ tile }) => tile);
}
