---
name: Ganymede
description: A desktop project archive and canvas for ideas.
colors:
  brand-blue: "#0073d5"
  brand-sky: "#73cdff"
  brand-mint: "#4ae4a1"
  bg: "#f1f3f5"
  surface: "#ffffff"
  backdrop: "#f8f9fa"
  fg: "#252c33"
  muted: "#53606c"
  line: "#d6dce2"
  control-line: "#798693"
  primary: "#0073d5"
  primary-hover: "#0068c1"
  on-primary: "#ffffff"
  primary-ink: "#0066b9"
  secondary: "#057d78"
  shape-blue: "#41b6ff"
  shape-yellow: "#ffb928"
  shape-green: "#52d889"
  shape-red: "#ff797d"
  shape-gray: "#acbaca"
  danger: "#c12c3a"
  on-danger: "#ffffff"
  skeleton: "#e7ebef"
  print: "#ffffff"
  print-edge: "#9db5ce"
  print-shade: "#cde4fa"
  note: "#ffeb8d"
  note-paper: "#fff4c1"
  note-ink: "#443309"
typography:
  display:
    fontFamily: '"Barlow Semi Condensed", "Arial Narrow", sans-serif'
    fontSize: "48px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.03em"
  display-compact:
    fontFamily: '"Barlow Semi Condensed", "Arial Narrow", sans-serif'
    fontSize: "36px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.03em"
  wordmark:
    fontFamily: '"Barlow Semi Condensed", "Arial Narrow", sans-serif'
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1
  body:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", sans-serif'
    fontSize: "14px"
  section-label:
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.015em"
rounded:
  sm: "4px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  2xl: "18px"
spacing:
  "2": "8px"
  "3": "12px"
  "4": "16px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 16px"
  button-icon:
    textColor: "{colors.primary-ink}"
    rounded: "{rounded.md}"
    size: "32px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 12px"
  projects-back:
    textColor: "{colors.fg}"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 8px"
  project-cover:
    textColor: "{colors.fg}"
    rounded: "{rounded.xl}"
---

# Ganymede Design System

## Overview

**The photographic print archive**

Ganymede's mark keeps its two overlapping circles. The blue planet and mint moon catch light from the upper left. A stack of prints identifies each project. A neutral canvas gives the same prints, notes, and drawings room to stand out.

**Key characteristics**

- Project covers show saved images.
- Blue identifies actions and selection. Turquoise marks connections and file drop targets.
- Prints fan out on hover and keyboard focus.

## Colors

The [landscape on the Ganymede site](https://jaoangeloni.github.io/ganymede/media/prints/field.webp) pairs a blue sky with green hills. The mark and photo icon share the same sky and mint gradients inspired by that [Frutiger Aero](https://cari.institute/aesthetics/frutiger-aero) palette.

Use the primary blue consistently for actions, focus and selection, following the [Windows color guidelines](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/color). Pair white labels with azure buttons in light mode and navy labels with sky blue buttons in dark mode. Reserve yellow paper for notes and pair destructive controls with `on-danger`. Keep outlines and handles visible so [selection has a cue beyond hue](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).

| Contrast pair                  |   Light |    Dark |
| ------------------------------ | ------: | ------: |
| Body text on solid surfaces    | 14.12:1 | 15.36:1 |
| Muted text on canvas           |  5.80:1 | 10.05:1 |
| Primary label on base blue     |  4.76:1 |  8.66:1 |
| Primary label on shaded blue   |  5.83:1 |  6.36:1 |
| Note text on deepest yellow    |  8.09:1 |  8.09:1 |
| Focus outline on canvas        |  5.24:1 | 11.87:1 |
| Field border on solid surfaces |  3.72:1 |  3.20:1 |

Maintain at least 4.5:1 for regular text and 3:1 for the lines and focus indicators needed to identify controls. Use `control-line` to define fields and outlined actions, `panel-line` for floating workspace boundaries, and `line` for quiet separators. [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

The frontmatter records the light defaults. Use the CSS custom properties for the active theme. [Theme tokens](src/styles/index.css)

## Typography

Use locally bundled Barlow Semi Condensed Semibold for display titles and the Ganymede wordmark. Use 14px system sans for controls, project names, and notes, with semibold weight for names and 12px for secondary metadata. Use tabular figures for counts and zoom. [Apple typography guidelines](https://developer.apple.com/design/human-interface-guidelines/typography)

## Layout

A floating gallery of saved images sits above the index heading. Small framed prints drift in staggered rows with varied depth. Drag to pan, scroll or use the zoom buttons to resize the scene, and select a print to open its project. The gallery fills the visible area at different zoom levels and pauses when reduced motion is requested. It appears once a project has images. The index is capped at 80rem, with 184px minimum grid tracks and 136px minimum tracks at 600px and below.

The workspace keeps a collapsible Elements sidebar and a compact canvas toolbar. Reference search opens results on the right of the workspace. The Projects button in the sidebar returns to the index. The index and workspace sit side by side: opening a project slides the workspace in from the right, and returning slides the index back in from the left.

## Elevation & Depth

The front print lifts and the others fan out on hover or keyboard focus. Reduced motion keeps the prints still.

The sidebar and catalog use opaque surfaces. Their title bars are blue in light mode and have a soft silver highlight in dark mode. The dark canvas, panels, and print frames use neutral charcoal tones. Color remains in icons, actions, selections, and board content. Floating menus and dark workspace toolbars use a 93% opaque surface over a blurred backdrop. Check contrast over black in light mode and white in dark mode. Panels stay opaque when blur is unavailable or the user requests reduced transparency.

Keep highlights on the print frame so the image retains its original colors. Notes use a single yellow sheet with a folded corner. Give prints and notes the same resting, hovered and lifted shadows. Filled rectangles use a brighter inner border and a stronger tint in dark mode. The five swatches use dedicated shape colors. Outline rectangles keep a clear center.

Primary actions and the search submit button share a narrow top highlight and a shaded lower edge. Pressing them moves the shadow inward. Keep quiet actions and window controls flat.

## Shapes

The original overlapping circles appear in the title bar and beside the Projects heading. Use 4px for small inner corners, 8px for compact controls, 10px for canvas items, 14px for larger surfaces, and 18px for dialogs. Canvas prints and project covers share a beveled frame. Catalog thumbnails fill their tiles. Image previews open and close instantly. Notes retain a folded corner. [Tailwind radius tokens](https://tailwindcss.com/docs/border-radius)

## Components

- **Project cover.** Stack up to three distinct prints. Use a stack of empty prints with an image icon when the project has no images. Keep the name and item count below the cover. Underline the name on keyboard focus.
- **Icons.** Use a colored outline, a narrow inner highlight and a gradient from the upper left. Use 18px colored icons for layers and 22px icons for the main canvas tools. Keep navigation arrows, zoom and window controls simple and single-color.
- **Search.** A gold magnifier over stacked prints identifies image search and similar images. A blue magnifier filters local projects.
- **Buttons and fields.** Text buttons share one 36px shape (`action-button`) in filled, danger, quiet and outline variants. Icon buttons are 32px and main canvas tools are 34px. Text actions inside notices and panels use the small `noticeAction` style. Fields sit on the surface with a control-line ring. Inline renames use an underline field. Focus uses a 2px outline in the active theme.
- **Floating surfaces.** Panels, menus, dialogs, notices, tooltips and canvas tool bars all use a 1px line edge with the float shadow. Panels and notices keep an 8px inset from the window and sidebar edges.
- **Workspace navigation.** Use a back chevron and the project name in the expanded sidebar. Keep the chevron and accessible name when the sidebar collapses.

## Do's and Don'ts

- Give icon-only controls tooltips and accessible names.
- Fill project previews with saved project content.
