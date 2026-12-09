# Ganymede

**Ideas, found and arranged.** Search for an idea, pin the images that fit, and compose them with notes
and arrows on a canvas that feels like your studio wall.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/ganymede-dark.png" />
  <img src="docs/media/ganymede-light.png" alt="Ganymede with a project open: prints, notes and arrows on the canvas, the Elements sidebar on the left and similar images on the right" />
</picture>

[![Release](https://img.shields.io/github/v/release/jaoangeloni/ganymede)](https://github.com/jaoangeloni/ganymede/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Ganymede is a simple, lightweight and fast desktop app for anyone who wants a space to organize ideas, whether it's a
mood board, a project plan or a wall of inspiration. Searching, collecting and arranging images happen in one window,
and your projects stay on your computer.

## What you can do

**Keep a shelf of projects.** Each project is a folder, and its cover is made of the images inside. Hover one and its
prints lift out. A reel of everything you've saved drifts across the top, so the shelf always looks like your work.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/projects-dark.png" />
  <img src="docs/media/projects-light.png" alt="The project shelf: a reel of saved images above yellow folders, one lifting its prints on hover" />
</picture>

**Search without leaving the canvas.** Type what you have in mind in the bar at the bottom, like "frutiger aero
wallpaper green hills blue sky". Results open beside the board. Click one, or drag it, and it lands on the canvas as a
print. Scroll for more.

**Find similar.** Select a print and ask for more like it. Ganymede finds images that share its look, and keeps
loading as you scroll, so one good reference becomes a whole wall.

![Selecting a print of green hills, finding similar images and placing one of them on the board](docs/media/similar.gif)

**Compose on a board.** Pin photos, write sticky notes, frame areas with colored rectangles and draw arrows from any
edge to another. Prints tilt and land like paper. Double-click one to see it large, step through the board with the
arrow keys and open the page it came from.

![Writing a note, connecting it to a print, drawing a rectangle and moving a print into it, then enlarging a print](docs/media/board.gif)

**Stay organized.** The Elements sidebar lists everything on the board. Group items into folders, rename them, and
select from the list or the canvas.

**Bring your own images.** Drop files in, paste from the clipboard or import from your computer.

**Light or dark.** Switch themes from the title bar. Both are built from the same mineral paper, indigo ink and
yellow notes.

**Private by default.** No account and no cloud. Projects and imported images are saved on your machine. A text search
sends your words to Bing Images, and Find similar sends a small preview of the selected print to Same Energy.

## Shortcuts

| Keys            | Action                     |
| --------------- | -------------------------- |
| `Ctrl K` or `F` | Find images                |
| `V` `N` `R`     | Select, note, rectangle    |
| `L`             | Connect two selected items |
| `Ctrl O`        | Import image files         |
| `Ctrl E`        | Fit the board              |
| `Ctrl 0`        | Actual size                |
| `Space` + drag  | Pan                        |

## Download

Get the Windows installer (`-setup.exe`) or the Linux `.deb`/`.AppImage` from the
[latest release](https://github.com/jaoangeloni/ganymede/releases/latest). Builds are unsigned: on Windows choose
"More info" → "Run anyway".

## Build from source

Install [Bun](https://bun.sh), [Rust](https://rustup.rs) and the
[Tauri prerequisites](https://v2.tauri.app/start/prerequisites/), then:

```bash
bun install
bun run tauri dev    # opens the app
```

`bun run dev` opens a browser preview that keeps projects in memory. `bun run tauri build` packages the desktop app.

## Contributing

Start with `src/App.tsx` for navigation, `src/features/board/Board.tsx` for the canvas, or `src-tauri/src/` for storage
and network requests. Before opening a pull request, run:

```bash
bun run format
bun run lint
bun run typecheck
bun run build
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
```

Explain the behavior you changed and how you verified it.

## License

[MIT](LICENSE) © João Pedro Angeloni Alvarenga

Barlow Semi Condensed is distributed under the [SIL Open Font License](public/licenses/barlow.txt).
[Font Awesome Free](https://fontawesome.com/) icons by Fonticons, Inc. are licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Ganymede adds theme colors to the icons.
