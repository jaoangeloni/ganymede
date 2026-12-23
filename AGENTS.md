# AGENTS.md

Ganymede is a local-first desktop app for organizing visual references and ideas on a canvas. It uses Tauri 2, Rust, React, TypeScript, Tailwind, and Vite.

## Development

```sh
bun install
bun run tauri dev
bun run dev
bun run format
bun run lint
bun run typecheck
bun run build
bunx prettier --check .
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml
bun run tauri icon src/assets/mark.svg    # after changing the logo, keep only the icons listed in tauri.conf.json
```

The browser preview keeps state in memory. The desktop app uses SQLite and local image files.

## Structure

- `src/App.tsx` routes between the project hub and the workspace.
- `src/state.ts` holds the immutable library reducer. Interaction state lives in the feature that owns it.
- `src/features/board/` owns canvas gestures, rendering, and placement. Other feature folders own search, the preview, and the shell.
- Keep feature entry points easy to find. Group supporting files into shallow subfolders such as `hooks/`, `utils/`, or `components/` when the grouping helps navigation.
- `src/components/` and `src/lib/` are for code shared across features. Only `src/lib/api.ts` talks to Tauri.
- `src/lib/store.ts` turns the library into rows and back. `src/lib/legacy.ts` recovers libraries saved by v0.1.0: keep it, people have them.
- `src-tauri/src/commands/` validates inputs and delegates to the Rust domain modules.

## Design and code

- Load `/ponytail` before coding and run `/ponytail-review` before delivery. Delete unnecessary code first. Reuse the codebase, standard library, and platform before adding abstractions or dependencies.
- Keep names and control flow readable. Write code, UI copy, docs, and commits in English. Express intent through names and structure, not comments.
- Keep validation, data-loss prevention, security, keyboard access, and reduced motion support. Preserve saved spaces when changing the data format.
- Follow `DESIGN.md`. Prefer Tailwind utilities, keep tokens and materials in `src/styles/index.css`, and reuse `IconButton`, `MenuItem`, `TextField` and `action-button` instead of styling a new control.
- Give canvas gestures immediate visual feedback. Use motion to show what moved, what can receive a drop, or what just arrived, and keep controls usable with reduced motion.
- WebKitGTK, the Linux webview, stops painting elements that animate inside CSS columns and blurs repeated backgrounds while zooming. Keep the separate lists in `SearchGrid` and the drawn `DotGrid`.
- Keep Tauri permissions minimal. Recover poisoned mutex guards and avoid runtime `unwrap()` or `expect()`.
- Send the user's query to Bing's `/images/async` results page only after a user action. Use human volume and respect Bing blocks. Load more through the `data-nextUrl` of the last page: it tells Bing what was already shown.
- Use Conventional Commits. Keep planning files out of the repository.
