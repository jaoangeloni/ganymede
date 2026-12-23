# Architecture

Ganymede is a desktop app in two halves. The interface is a React page that draws everything you see, and the core is a
small Rust program that saves your work and speaks to the web. They live in one window, thanks to
[Tauri](https://v2.tauri.app), and meet in a single file.

## The big picture

![From left to right: the interface, made with React, reaches the Rust core through a single file, api.ts. The core saves projects and images on your disk, and searches the web: Bing, Same Energy and image sites.](media/diagram-layers.webp)

The interface never touches the disk. It asks the core through `src/lib/api.ts`, and commands on the Rust side check
what arrives before passing it to the module that does the work.

Projects and thumbnails live in one SQLite database, and imported images are kept as files next to it. Bing Images
receives the words you search, and Same Energy receives a small copy of an image only when you click Find similar.
Images found there keep loading from the web, with a thumbnail saved on your computer as a backup.

## From an idea to a board

![Four steps in a row: find images, pin one, arrange it with a group, a note and an arrow, and keep the project. Four notes below say what happens inside the app: Rust asks Bing Images, the nearest free spot is chosen, one reducer handles every change, and only changes are written.](media/diagram-flow.webp)

Everything on the board belongs to one state object, and every change to it goes through one reducer. That keeps the
canvas, the sidebar and the saved copy in agreement. There is no save button: each change is written as it happens.

## Saving

The board changes first and saving follows. `src/lib/store.ts` turns the library into rows and sends only those that
differ from the last save, so moving one image does not rewrite the other projects. SQLite writes them in one
transaction.

When you pin an image from the web, a background worker also saves its thumbnail. If the web links stop working, the
print shows that copy instead.

## Where to look

| Part                            | Where                                               |
| ------------------------------- | --------------------------------------------------- |
| Projects and workspace          | `src/App.tsx`                                       |
| Canvas, gestures and arrows     | `src/features/board/`                               |
| Search panel and results        | `src/features/search/`                              |
| Project shelf                   | `src/features/projects/`                            |
| Sidebar, preview and window     | `src/features/shell/`                               |
| State and every action          | `src/state.ts`                                      |
| Rows, saving and loading        | `src/lib/store.ts`                                  |
| Bridge to Rust                  | `src/lib/api.ts`                                    |
| Checks on what the core accepts | `src-tauri/src/commands/`                           |
| Database, files and thumbnails  | `src-tauri/src/store.rs`                            |
| Bing Images                     | `src-tauri/src/bing.rs`                             |
| Same Energy                     | `src-tauri/src/visual_search.rs`                    |
| Images from links               | `src-tauri/src/download.rs`                         |
| Colors, materials and motion    | [`DESIGN.md`](../DESIGN.md), `src/styles/index.css` |
