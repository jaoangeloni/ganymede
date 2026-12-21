import { expect, test } from "bun:test";
import {
  GALLERY_ZOOM,
  galleryPrints,
  galleryTiles,
  zoomGallery,
  type GalleryPrint,
} from "../src/features/projects/gallery";
import { newSpace } from "../src/state";
import type { Reference } from "../src/types";

const reference = (id: string): Reference => ({
  id,
  source: "url",
  imageUrl: id,
  thumbUrl: id,
  sourceUrl: "",
  width: 160,
  height: 100,
});

test("gallery zoom keeps the point under the cursor fixed and clamps to its limits", () => {
  const view = { x: -28, y: 5, scale: 1 };
  const point = { x: 312, y: 120 };
  const zoomed = zoomGallery(view, point, 1.3);
  expect(zoomed.scale).toBe(1.3);
  expect(zoomed.x + (point.x - view.x) * zoomed.scale).toBeCloseTo(point.x);
  expect(zoomed.y + (point.y - view.y) * zoomed.scale).toBeCloseTo(point.y);
  expect(zoomGallery(view, point, 0).scale).toBe(GALLERY_ZOOM.min);
  expect(zoomGallery(view, point, 10).scale).toBe(GALLERY_ZOOM.max);
});

test("zoom changes print size and keeps each part of the viewport populated", () => {
  const project = newSpace("project");
  const prints: GalleryPrint[] = Array.from({ length: 240 }, (_, index) => ({
    reference: reference(`${index}`),
    project,
  }));
  const size = { width: 1160, height: 340 };
  const averageWidth = (tiles: ReturnType<typeof galleryTiles>) =>
    tiles.reduce((width, tile) => width + tile.width, 0) / tiles.length;
  const far = galleryTiles(prints, size, { x: -257, y: 860, scale: GALLERY_ZOOM.min }, 48);
  const near = galleryTiles(prints, size, { x: 1040, y: -440, scale: GALLERY_ZOOM.max }, 84);
  expect(averageWidth(near)).toBeGreaterThan(averageWidth(far) * 1.8);
  for (const tiles of [far, near]) {
    for (const x of [0.125, 0.375, 0.625, 0.875]) {
      for (const y of [0.25, 0.75]) {
        expect(
          tiles.some((tile) => Math.abs(tile.x / size.width - x) < 0.125 && Math.abs(tile.y / size.height - y) < 0.25),
        ).toBe(true);
      }
    }
  }
});

test("shared references appear once and retain their source project", () => {
  const first = newSpace("first");
  const second = newSpace("second");
  first.board.pins.push({ refId: "shared", x: 0, y: 0, w: 100 });
  second.board.pins.push({ refId: "alias", x: 0, y: 0, w: 100 });
  const shared = reference("shared");
  const prints = galleryPrints([first, second], { shared, alias: { ...shared, id: "alias" } });
  expect(prints).toHaveLength(1);
  expect(prints[0].project).toBe(second);
  expect(galleryTiles(prints, { width: 1160, height: 340 }, { x: 0, y: 0, scale: GALLERY_ZOOM.min }, 0)).toHaveLength(
    1,
  );
});

test("a partial row is balanced across the gallery instead of leaving empty slots", () => {
  const project = newSpace("project");
  const prints = Array.from({ length: 74 }, (_, index) => ({ reference: reference(`${index}`), project }));
  const tiles = galleryTiles(prints, { width: 1160, height: 340 }, { x: 0, y: 0, scale: 1 }, 0);
  expect(tiles).toHaveLength(prints.length);
  expect(tiles.some((tile) => tile.x < 120 && tile.y < 56)).toBe(true);
  expect(tiles.some((tile) => tile.x > 1040 && tile.y > 284)).toBe(true);
});
