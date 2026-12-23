<div align="center">

<img src="docs/media/sphere.svg" width="280" alt="" />

# Ganymede

**A simple app for anyone who wants to organize their ideas.**

<a href="https://github.com/jaoangeloni/ganymede/releases/latest"><img src="docs/media/button-windows.png" height="36" alt="Download for Windows" /></a>
<a href="https://github.com/jaoangeloni/ganymede/releases/latest"><img src="docs/media/button-linux.png" height="36" alt="Download for Linux" /></a>
<a href="https://jaoangeloni.github.io/ganymede/"><img src="docs/media/button-site.png" height="36" alt="Visit the site" /></a>

[![Release](https://img.shields.io/github/v/release/jaoangeloni/ganymede?color=1180f0&label=release)](https://github.com/jaoangeloni/ganymede/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/jaoangeloni/ganymede/ci.yml?branch=main&color=1180f0&label=checks)](https://github.com/jaoangeloni/ganymede/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-1180f0)](LICENSE)
![Tauri 2](https://img.shields.io/badge/Tauri-2-6a4fe0)
![Rust](https://img.shields.io/badge/Rust-6a4fe0)
![React 19](https://img.shields.io/badge/React-19-6a4fe0)

</div>

A clear board shows in one look what would take a long text to describe. Use Ganymede for a mood board, or for anything
that is easier to see than to explain.

- **Search without leaving the canvas.** Results from the web open beside your board, and one click pins them.
- **Your projects stay on your computer.** No account and no login.
- **Light and free.** The Windows installer is about 3 MB, and the code is open source.

## <img src="docs/media/icons/web.svg" width="28" align="top" alt="" /> The web is on the canvas

Type what you have in mind and click the results you like. They fly into place, with no extra tabs or files to save.

<img src="docs/media/search.webp" width="100%" alt="Searching for frutiger aero city from an empty board and clicking three results, which land side by side on the canvas" />

## <img src="docs/media/icons/catalog.svg" width="28" align="top" alt="" /> One good image leads to the next

Found something close to what you want? Select it and ask for similar images. One reference can grow into a whole wall.

<img src="docs/media/similar.webp" width="100%" alt="Selecting a photo of leaves over water, choosing Find similar and pinning two of the images of water drops that come back" />

## <img src="docs/media/icons/note.svg" width="28" align="top" alt="" /> Think with your hands

Write notes, group with color and draw arrows between anything. It works like a studio wall, without the tape.

<img src="docs/media/compose.webp" width="100%" alt="Writing a note, connecting it to an image with an arrow, drawing a green rectangle and moving two images into it" />

## <img src="docs/media/icons/folder.svg" width="28" align="top" alt="" /> Every idea has its shelf

A project is a space of its own, with its own images, mood and direction. Hover over a stack to fan it out, and click to
pick up where you left off.

<img src="docs/media/projects.webp" width="100%" alt="The project shelf: ten stacks of images, with the one under the pointer fanned out" />

## Keyboard shortcuts

| Keys            | Action                        |
| --------------- | ----------------------------- |
| `Ctrl K` or `F` | Search images on the web      |
| `V` `N` `R` `W` | Select, note, rectangle, wand |
| `L`             | Connect two selected items    |
| `Ctrl O`        | Import image files            |
| `Ctrl E`        | Fit the board                 |
| `Ctrl 0`        | Actual size                   |
| `Ctrl Z`        | Bring back what you removed   |
| `Space` + drag  | Pan                           |

## How it is built

The interface is React, the core is Rust, and they meet in a single file. Everything that saves your work or talks to the
web goes through the core.

<img src="docs/media/diagram-layers.webp" width="100%" alt="From left to right: the interface, made with React, reaches the Rust core through a single file, api.ts. The core saves projects and images on your disk, and searches the web: Bing, Same Energy and image sites." />

See [the architecture page](docs/architecture.md) for the details and [DESIGN.md](DESIGN.md) for the look and the motion.

## Build from source

Install [Bun](https://bun.sh), [Rust](https://rustup.rs) and the
[Tauri prerequisites](https://v2.tauri.app/start/prerequisites/), then:

```bash
bun install
bun run tauri dev    # opens the app
```

`bun run dev` opens a browser preview that keeps projects in memory. `bun run tauri build` packages the desktop app.

## Contributing

Ideas and fixes are welcome. Before opening a pull request, run:

```bash
bun run format
bun run lint
bun run typecheck
bun run build
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml
```

Then explain what changed and how you checked it.

## License

[MIT](LICENSE) © João Pedro Angeloni Alvarenga

Barlow Semi Condensed is distributed under the [SIL Open Font License](public/licenses/barlow.txt).
