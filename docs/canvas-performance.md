# Canvas performance: work in progress

Panning 1200 images went from 26 to 59 fps in Chrome. **This branch is not ready to merge:** in WebKitGTK, the engine of
the Linux app, the new version runs out of memory while zooming with 300 images. That is the next thing to solve.

Delete this file and `bench/` before merging.

## Rules

- Only gains. Nothing may flicker, pixelate, lose sharpness, change behavior or lose an animation.
- KISS, YAGNI, no comments in the code. Follow `AGENTS.md` and `DESIGN.md`.
- No co-author in commits. Do not merge or publish without approval.
- Run every test in the background, with no visible window.

## What is on the branch

| Change                                                                                      | Where                                                       |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Items far from the window are not displayed                                                 | `camera.ts` (`nearby`), `BoardScene.tsx` (`data-away`)      |
| The pan and drag cursors left the items: swapping the class restyled all of them            | `Board.tsx` (`hold`)                                        |
| Panning does not render the item list or the sidebar                                        | `BoardScene.tsx` (`Items`), `Layers.tsx`, `Workspace.tsx`   |
| A picture swaps sizes after the next one is decoded, and drops the original when not needed | `Picture.tsx`                                               |
| Items are drawn at 1x below 50% zoom and at 2x above it                                     | `camera.ts` (`rasterScale`), `textZoom` in `BoardScene.tsx` |
| The wand compares each spot only with its neighbors                                         | `geometry.ts` (`crowdOf`)                                   |

## Chrome

1200 images of 640 px, production build, integrated Intel GPU, 1600×900. The machine had other work running, so always
compare the old and the new version in the same session.

| Scenario                       | Before                     | Now                   |
| ------------------------------ | -------------------------- | --------------------- |
| Pan at 100%                    | 26 fps, worst frame 867 ms | 59 fps, 33 ms         |
| Select at 100%                 | 34 fps                     | 59 fps                |
| Zoom, second pass              | 31 fps, worst frame 117 ms | 38–41 fps, 67–117 ms  |
| Zoom, first pass               | 22 fps, worst frame 183 ms | 25–29 fps, 183–317 ms |
| Pan with everything visible    | 16 fps                     | 47–56 fps             |
| Select with everything visible | 36 fps                     | 57 fps                |
| Room for 10 wand images        | 749 ms                     | about 70 ms           |

## Open problem: memory in WebKitGTK

- With 300 images **at rest** both versions use the same graphics memory, 1.4 to 1.5 GB.
- **While panning and zooming** the new one passed 2.4 GB and was killed at the 3 GB limit. The old one finished the same
  script at about 1.1 GB. That was one run of each: repeat it before concluding.
- Untested suspects: layers created again by each `display: none` and by each change of `zoom`, with the old textures
  released late.

## Next steps

1. Repeat the WebKitGTK run, panning and zooming separately.
2. Turn off one piece at a time (`data-away`, `rasterScale`, the picture swap) until the peak is explained.
3. Compare screenshots of both versions at 20%, 50%, 100% and 200%, in both themes, with notes, rectangles, arrows and a
   selection.
4. Film panning and zooming in WebKitGTK and look for blank frames.
5. Check that notes wrap the same: their text is scaled back by `textZoom`.
6. Test the Tauri app with local files, which have 256 and 640 px versions. The browser preview has only one size.
7. Shorten the worst frame of the first zoom pass.
8. Consider WebGL only after that. A prototype with 1200 images took 1.8 ms per frame, without full frames, notes or
   animations.

## Tried and dropped

- **No `will-change` on the items:** zooming 200 images fell from 54 to 30 fps.
- **`content-visibility: hidden` instead of `display: none`:** building the scene went from 1 to 106 ms per frame in Chrome.
- **A layer for the camera:** no gain.
- **Three raster steps:** the change with 1200 visible items stalled for 200 ms.
- **The reveal animation on a thousand pictures at once:** it froze Chrome for more than 40 s, so small pictures skip it.

## Measuring

```sh
bunx vite build --outDir /tmp/new
bunx vite preview --outDir /tmp/new --port 1430
node bench/chrome.mjs 1430 1200 100    # or fit, with everything visible
bash bench/webkit.sh 1430 300
bun bench/scatter.ts                   # must end with the hash 68079e77aac65f52
```

Build `feat/wand` the same way on another port for the old version. The scripts need Linux with systemd and Google Chrome;
the WebKit one also needs `xvfb` and WebKitGTK with Python GObject.
