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
```

The browser preview keeps state in memory. The desktop app uses SQLite and local image files.

## Structure

- `src/App.tsx` routes between the project hub and the workspace.
- `src/state.ts` holds the immutable library reducer. Interaction state lives in the feature that owns it.
- `src/features/board/` owns canvas gestures, rendering, and placement. Other feature folders own search, the preview, and the shell.
- Keep feature entry points easy to find. Group supporting files into shallow subfolders such as `hooks/`, `utils/`, or `components/` when the grouping helps navigation.
- `src/components/` and `src/lib/` are for code shared across features. Only `src/lib/api.ts` talks to Tauri.
- `src-tauri/src/commands/` validates inputs and delegates to the Rust domain modules.

## Design and code

- Load `/ponytail` before coding and run `/ponytail-review` before delivery. Delete unnecessary code first. Reuse the codebase, standard library, and platform before adding abstractions or dependencies.
- Keep names and control flow readable. Write code, UI copy, docs, and commits in English. Express intent through names and structure.
- Keep validation, data-loss prevention, security, keyboard access, and reduced motion support. Preserve saved spaces when changing the data format.
- Prefer Tailwind utilities. Keep shared design tokens and custom CSS in `src/styles/index.css`. Use shared controls for a consistent desktop UI.
- Give canvas gestures immediate visual feedback. Use motion to show what moved, what can receive a drop, or what just arrived, and keep controls usable with reduced motion.
- Keep Tauri permissions minimal. Recover poisoned mutex guards and avoid runtime `unwrap()` or `expect()`.
- Send the user's query to Bing's `/images/async` results page only after a user action. Use human volume and respect Bing blocks.
- Use Conventional Commits. Keep planning files out of the repository.
