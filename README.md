# Ganymede

Ganymede is a local-first desktop app for organizing visual references and ideas on a canvas. Create a project, import images or search for references, and connect them with notes and shapes.

The desktop app saves projects and imported images on your computer. Text searches send your query to Bing Images. **Find similar** sends a JPEG preview to Same Energy and Semantic Art Search when selected.

## Run locally

Install [Bun](https://bun.sh), [Rust](https://rustup.rs), and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```sh
bun install
bun run tauri dev
```

Use `bun run dev` for the browser preview, which keeps projects in memory. Use `bun run tauri build` to package the desktop app.

## Contributing

Start with `src/App.tsx` for navigation, `src/features/board/Board.tsx` for the canvas, or `src-tauri/src/` for storage and network requests.

```sh
bun run format
bun run lint
bun run typecheck
bun run build
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
```

Open a pull request that explains the behavior you changed and how you verified it.

## License

[MIT](LICENSE) © João Pedro Angeloni Alvarenga

Barlow Semi Condensed is distributed under the [SIL Open Font License](public/licenses/barlow.txt).

[Font Awesome Free](https://fontawesome.com/) icons by Fonticons, Inc. are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Ganymede adds theme colors to the icons.
