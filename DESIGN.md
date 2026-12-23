# Design

Ganymede is a studio wall. The images carry the color, so the frame around them stays quiet, and gloss is kept for the
things you touch. The look comes from [Frutiger Aero](https://cari.institute/aesthetics/frutiger-aero): sky, glass and
light from above, with the flat spacing and plain type of a current desktop app.

Every value below lives in [`src/styles/index.css`](src/styles/index.css). Change it there first.

## Color

- **Sky** is the wall behind everything, one flat, pale blue. In the dark theme it is graphite, a step below
  the panels, and blue is left to icons and actions. It stays still. Only the canvas has dots: they follow the view, so
  an empty area still shows that it moved.
- **Neutrals** build panels and text.
- **Primary** marks what is active: focus, selection, links under the pointer, drop targets. It is never a background
  for large areas.
- **Four hues**, azure, iris, lemon and coral, each with a light, base, deep and edge step. Icons, jelly buttons and
  rectangles draw from them. A new icon uses these steps and no other colors, besides white. Mint is only for
  rectangles and arrows.
- **Ink** is the black of the wand and nothing else. Its white outline keeps it readable over any image, in both themes.
- **Arrows** are green, a pastel core inside a darker outline, so they stay readable on the sky. They turn primary under
  the pointer or when selected.
- Each semantic token holds both themes in one line with `light-dark()`. A component never asks which theme is on.
- The app opens in light. Only the person changes the theme, and the choice is kept.

## Materials

| Material | Class                           | Where                                        |
| -------- | ------------------------------- | -------------------------------------------- |
| Panel    | `window-panel`, `window-title`  | Sidebar, search results and search bar       |
| Glass    | `glass`                         | Bars and buttons that float over the canvas  |
| Floating | `floating-panel`                | Menus, dialogs, notices and tooltips         |
| Hover    | `glass-hover`, `glass-selected` | Any control under the pointer or switched on |
| Jelly    | `action-button`                 | The main action of a view, one at a time     |
| Print    | `pin-paper`, `print-image`      | Every saved or found image                   |
| Paper    | `note-paper`, `note-sheet`      | Notes                                        |

Glass belongs to controls, not to content, as in
[Apple's guidance on materials](https://developer.apple.com/design/human-interface-guidelines/materials). Glass
and floating surfaces blur the canvas behind them. Panels stay opaque. Light falls from the upper left on every icon, as
in the [Windows icon guidelines](https://learn.microsoft.com/en-us/windows/win32/uxguide/vis-icons).

A small control inside a row that already lights up, like the pencil in the sidebar, gets no frame of its own. Neither do
delete and "Find similar" in the tools above an element, nor the back and collapse buttons in the sidebar title: the icon
answers alone. The project name shows the line of the field it turns into. Coral marks what closes or removes:
`window-close` and the `danger` button.

Anything that floats over the canvas, like `ItemTools` and `SizeLabel`, is placed in screen coordinates, outside the layer
that zooms, so it stays sharp at every scale.

## Empty states

`ElementIcons`, a note, an image and a rectangle side by side, stands for a canvas with nothing to show: on the home, in
the sidebar and on a project without images. Below it goes a short label, and the main action when there is one. The
empty canvas has its own: a turning sphere of icons, evenly spaced and all the same size, that fade toward the back.

## Shape and space

- Corners are soft, like jelly. Buttons with text, fields and notices are pills. The bars over the canvas are softer
  squares: 16px for the toolbar and 15px for the tools above an element, each 5px more than its buttons. Icon buttons
  and rows take 12px, menus 16px, panels, dialogs, prints and canvas items 24px. On the canvas a corner never takes more
  than a quarter of a side, so a small rectangle stays a rectangle. A nested corner is always smaller than the one
  around it: an image takes half the radius of its frame.
  ([Windows geometry](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/geometry))
- An image is the same print everywhere: the frame is 15px on the canvas, in the results and on a project cover.
- Spacing follows a 4px grid. Panels keep 8px from the window and from each other.
- Icon buttons are 32px, or 36px in the canvas toolbar and 30px in the tools above an element. Main buttons and fields
  are 36px tall. Text actions in notices and element tools follow the height of their bar. Nothing you can click is
  smaller than [24px](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

## Type

Barlow Semi Condensed is for titles. Everything else uses the system font at 14px, or 12px for counts and labels.

## Icons

Glass icons name a subject or an action: a note, an image, delete. The rectangle is the model: one hue of glass with a
colored 1.2 outline, an inner highlight, a glow at the bottom and a lighter slice cut diagonally across the top. Details
are white, or the outline color where white would fade. A second hue only sets apart a second object, never a part of
the first, or the icon reads as an emoji. Line icons navigate or control the window: back, more, close. Both share a
24-unit grid in [`Icon.tsx`](src/components/Icon.tsx). A notice opens with the glass icon of what happened.

The logo is three round drops of water, set apart and joined by thin necks, each with the same outline, highlight and
slice as the icons. The silhouette must read as three balls at 24px. [`mark.svg`](src/assets/mark.svg) is the only copy:
the title bar, the favicon and the app icons all come from it. It wobbles under the pointer.

While something loads, the note, image and rectangle of the empty states hop one after the other, like loading dots. On a
button they cover the label, so the button keeps its size.

## Motion

Motion shows where something came from or went. A dialog grows from the button that opened it, a search result flies to
its place on the canvas, and the rows of a list slide to close a gap.

- There are three durations: `--fast` for feedback, `--base` for things that move or appear, `--slow` for a change of
  place. A spring needs longer to settle and sets its own.
- There are four curves: `swift` for feedback and fades, `glide` for travel, `soft` for landing, and `jelly` for what was
  touched, like a pressed button or a pin that arrives.
- CSS animates whatever it can, through the `--animate-*` tokens. [`motion.ts`](src/lib/motion.ts) covers what depends on
  positions: `leave` plays an exit before the state changes, and `ghost` leaves a copy behind when React removes an
  element at once. [`Reflow`](src/components/Reflow.tsx) moves the rows of a list.
- An image is in one place at a time. A result leaves the list when it goes to the canvas and returns to the same spot
  when it is removed from there.
- The wand replaces the pointer and carries a small field below it. Long text wraps, then scrolls after five lines. The
  search bar hides at once and rises back into place when the wand is put away.
- The wand tips slightly while the button is down, with no bounce. Each search has ten rounds, counted in the bar. After
  the last one the pointer returns and the bar empties. Picking up the wand again refills them.
- While a round loads, the three hopping icons mark where the wand was clicked. Then the images burst from that point,
  overshoot and land in the free space around, never on top of another image or note. The nearest items recoil, except
  those an arrow joins.
- Results run in two columns that close every gap. What is on screen keeps its side: only the last images change column,
  to keep both ends level, and more arrive when the list runs low. A photo republished by another site appears once.
- A new arrow draws itself from its source and its head lands last. The elements it joins stay still.
- What a project already had stays still when it opens. Drawing and resizing follow the pointer with no spring, and
  dragging several elements or removing a large group plays nothing.
- Animate `transform` and `opacity` where possible. Everything stops with `prefers-reduced-motion`.

## Limits

- No explanatory text in the interface. State, icon and a short label do the job.
- Icon-only controls have an accessible name and a tooltip.
- In both themes text keeps 4.5:1 contrast, and icons, field outlines, arrows and rectangles keep
  [3:1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). A glass edge is softer, so the icon or label
  inside it has to be enough on its own.
- Images keep their own colors. Highlights stay on the frame.
- An imported image with transparency sits on translucent white in both themes, never on black.
- A GIF plays wherever it shows. Its still thumbnail holds the place until it loads.
