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
  primary-hover: "#3f32be"
  on-primary: "#ffffff"
  primary-ink: "#4a3bdb"
  secondary: "#f1d06a"
  on-secondary: "#2b1c00"
  danger: "#9c342e"
  on-danger: "#fffaf4"
  skeleton: "#eae3e4"
  print: "#faf7f3"
  print-mat: "#faf7f3"
  paper-line: "#ddd5d4"
  note: "#f1d06a"
  note-paper: "#f7e5af"
  note-ink: "#2b1c00"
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
- Mineral paper and ink frame indigo controls, yellow folders, and yellow notes.
- Previews lift out of each folder in sequence.

## Colors

Derive indigo controls from the mark's indigo and lilac. Fill yellow icons and folders with the mark's yellow. Derive note paper and the details of smaller yellow icons from that same color. Pair filled destructive controls with `on-danger`.

Maintain at least 4.5:1 for regular text and 3:1 for the lines and focus indicators needed to identify controls. Use `control-line` to define search fields and outlined actions. Use `line` for the quiet separators at the window chrome and canvas boundaries. [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

The frontmatter records the light defaults. Use the CSS custom properties for the active theme. [Theme tokens](src/styles/index.css)

## Typography

Use locally bundled Barlow Semi Condensed Semibold for display titles and the Ganymede wordmark. Use 14px system sans for controls, project names, and notes, with semibold weight for names and 12px for secondary metadata. Use tabular figures for counts and zoom. [Apple typography guidelines](https://developer.apple.com/design/human-interface-guidelines/typography)

## Layout

A masonry reel of small shuffled prints from every project drifts left above the index title, cropped at its edges. It is hidden until a project has images. The title and controls sit directly on a plain backdrop, above a wrapping folder grid. The index is capped at 80rem, with 184px minimum grid tracks and 136px minimum tracks at 600px and below.

The workspace keeps a collapsible Elements sidebar and a compact canvas toolbar. Reference search opens results on the right of the workspace. The Projects button in the sidebar returns to the index. The index and workspace sit side by side: opening a project slides the workspace in from the right, and returning slides the index back in from the left.

## Elevation & Depth

Previews sit behind the solid folder icon. Stagger the prints by 45ms on hover and keyboard focus, while the folder darkens on a lighter surface. Reduced motion shortens the lift and applies it immediately.

Canvas prints use resting, hovered, and lifted shadows. Solid selection and dashed connection outlines compensate for canvas zoom.

## Shapes

The original overlapping circles appear in the title bar and beside the Projects heading. A rounded tab and pocket give folders their silhouette. Use 4px for small inner corners, 8px for compact controls, 10px for canvas items, 14px for larger surfaces, and 18px for dialogs. Print mats have a 3px edge and notes retain a folded corner. [Tailwind radius tokens](https://tailwindcss.com/docs/border-radius)

## Components

- **Project folder.** Use the solid yellow Font Awesome Folder icon. Layer up to three distinct project images behind it. Keep the name and item count below the cover. Underline the name on keyboard focus.
- **Buttons and fields.** Text buttons share one 36px shape (`action-button`) in filled, danger, quiet and outline variants; icon buttons are 32px. Text actions inside notices and panels use the small `noticeAction` style. Fields sit on the surface with a control-line ring; inline renames use an underline field. Focus uses a 2px outline in the active theme.
- **Floating surfaces.** Panels, menus, dialogs, notices, tooltips and canvas tool bars all use a 1px line edge with the float shadow. Panels and notices keep an 8px inset from the window and sidebar edges.
- **Workspace navigation.** Use a back chevron and the project name in the expanded sidebar. Keep the chevron and accessible name when the sidebar collapses.

## Do's and Don'ts

- Give icon-only controls tooltips and accessible names.
- Fill folder previews with saved project content.
