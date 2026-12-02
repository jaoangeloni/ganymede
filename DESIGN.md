---
name: Ganymede
description: A desktop project archive and canvas for visual references.
colors:
  bg: "#ebe7e4"
  surface: "#faf7f3"
  backdrop: "#f3efea"
  fg: "#26232e"
  muted: "#645c68"
  line: "#d8cfd1"
  control-line: "#82768c"
  primary: "#4a3bdb"
  primary-hover: "#3f31c2"
  on-primary: "#fffaf4"
  primary-ink: "#4a3bdb"
  secondary: "#f1d06a"
  secondary-ink: "#795021"
  on-secondary: "#382719"
  danger: "#9c342e"
  on-danger: "#fffaf4"
  skeleton: "#eae3e4"
  print: "#faf7f3"
  print-mat: "#faf7f3"
  paper-line: "#ddd5d4"
  note: "#dfbd88"
  note-paper: "#f1d8ae"
  note-ink: "#392c25"
  folder-indigo: "#6b59f2"
  folder-ochre: "#b77524"
  folder-clay: "#c16a52"
  folder-shade: "#272237"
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
    textColor: "{colors.muted}"
    rounded: "{rounded.md}"
    size: "32px"
  field:
    backgroundColor: "{colors.skeleton}"
    textColor: "{colors.fg}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 12px"
  projects-back:
    textColor: "{colors.fg}"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 8px"
  project-folder:
    textColor: "{colors.fg}"
    rounded: "{rounded.xl}"
---

# Ganymede Design System

## Overview

**The photographic print archive**

Ganymede's name and original mark of two overlapping circles guide the visual direction. The project index feels like an archive of photographic prints. Matte folders give saved references a place on the index, and the workspace gives the same prints, notes, and drawings room on the canvas.

**Key characteristics**

- The contents of a project identify its folder.
- Mineral paper and ink frame saturated indigo, gold, and folder stocks.
- A single lift makes a folder's previews easier to see.

## Colors

The mark supplies the light theme's primary indigo and the gold fill for placement feedback. A brighter indigo serves as the dark primary fill, with separate, lighter ink for focus and text. The indigo, ochre, and clay folder stocks use higher OKLCH chroma and the same pigments in both themes. Mineral-paper and ink backgrounds keep the canvas quiet. Pair filled destructive controls with `on-danger`.

Maintain at least 4.5:1 for regular text and 3:1 for the lines and focus indicators needed to identify controls. Use `control-line` to define search fields and outlined actions. Use `line` for the quiet separators at the window chrome and canvas boundaries. [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

The frontmatter records the light defaults. Use the CSS custom properties for the active theme. [Theme tokens](src/styles/index.css)

## Typography

Use locally bundled Barlow Semi Condensed Semibold for display titles and the Ganymede wordmark. Use 14px system sans for controls, project names, and notes, with semibold weight for names and 12px for secondary metadata. Use tabular figures for counts and zoom. [Apple typography guidelines](https://developer.apple.com/design/human-interface-guidelines/typography)

## Layout

The project index shares the canvas backdrop and workspace panel styles. Its header groups the Ganymede mark, project count, search field, and creation button above a wrapping folder grid. The index is capped at 80rem, with 184px minimum grid tracks and 136px minimum tracks at 600px and below.

The workspace keeps a collapsible Layers sidebar and a compact canvas toolbar. Reference search opens results on the right of the workspace. The Projects button in the sidebar returns to the index.

## Elevation & Depth

A darker or lighter rear folder panel and a matte front pocket sandwich the previews. Overlapping prints rise together on hover and keyboard focus in one 240ms transition. The pocket stays in place. Reduced motion applies the same interaction state without a visible transition.

Canvas prints use resting, hovered, and lifted shadows. Solid selection and dashed connection outlines compensate for canvas zoom.

## Shapes

The original overlapping circles appear in the title bar and beside the Projects heading. A rounded tab and pocket give folders their silhouette. Use 4px for small inner corners, 8px for compact controls, 10px for canvas items, 14px for larger surfaces, and 18px for dialogs. Print mats have a 3px edge and notes retain a folded corner. [Tailwind radius tokens](https://tailwindcss.com/docs/border-radius)

## Components

- **Project folder.** Layer up to three distinct project images. A saved note or shape can stand in when a project has no images. An empty folder has a plain front pocket. Keep the name and item count below the cover.
- **Buttons and fields.** Use a filled indigo button for New project and compact icon buttons for recurring actions. Fields have a quiet fill. Focus uses a 2px outline in the active theme.
- **Workspace navigation.** Use a back chevron and Projects label in the expanded sidebar. Keep the chevron and accessible name when the sidebar collapses.

## Do's and Don'ts

- Give icon-only controls tooltips and accessible names.
- Fill folder previews with saved project content.
