# Ganymede

Ganymede is a local-first desktop app for collecting visual references, organizing them in projects, and arranging images, notes, and arrows on a canvas.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/ganymede-dark.png" />
  <img src="docs/media/ganymede-light.png" alt="Ganymede with a project open: prints, notes and arrows on the canvas, the Elements sidebar on the left and similar images on the right" />
</picture>

[![Release](https://img.shields.io/github/v/release/jaoangeloni/ganymede)](https://github.com/jaoangeloni/ganymede/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Import, drop, or paste images, or search Bing Images from the canvas. Find similar sends a JPEG preview of the selected image to Same Energy. Projects and imported images stay on your computer.

Project shelf ([light](docs/media/projects-light.png), [dark](docs/media/projects-dark.png)) · [Canvas demo](docs/media/board.gif) · [Similar image search](docs/media/similar.gif)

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
bun run tauri dev
```

`bun run dev` opens a browser preview that keeps projects in memory. `bun run tauri build` packages the desktop app.

## Contributing

Start with `src/App.tsx` for navigation, `src/features/board/Board.tsx` for the canvas, and `src-tauri/src/main.rs` for the desktop entry point. Run these checks before opening a pull request.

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
