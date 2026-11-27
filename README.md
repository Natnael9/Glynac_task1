# ChromaLayer — Browser-Based Photo & Design Editor

An in-browser photo editor and multi-layer design studio built with **React**, **TypeScript**, **Vite**, and **HTML5 Canvas** — featuring non-destructive edits, unlimited undo/redo history, local IndexedDB persistence, and client-side export.

## Demo

[![ChromaLayer Demo](./src/assets/demo.gif)](https://github.com/Natnael9/Glynac_task1/blob/main/src/assets/glynac_task1.mp4?raw=true)

[Watch Full Demo Video (MP4, 6.3 MB)](https://github.com/Natnael9/Glynac_task1/blob/main/src/assets/glynac_task1.mp4?raw=true)

## Features

- **Canvas Workspace**: Open local images (file picker or drag-and-drop) or load the built-in sample photo, cursor-centered wheel zoom, editable zoom percentage, Hand/`Space` pan, and Fit-to-screen.
- **Crop, Rotate, Flip & Resize**: Interactive crop overlay with `Free`, `1:1`, `4:3`, `16:9`, `3:2`, and `9:16` aspect-ratio presets, 90° CW/CCW rotation, horizontal/vertical flip, and canvas resize with aspect-ratio lock.
- **Non-Destructive Adjustments**: Live Brightness, Contrast, Saturation, and Blur sliders plus 8 curated presets (`Original`, `Vivid`, `Monochrome`, `Warm Film`, `Cool Crisp`, `High Contrast`, `Faded Matte`, `Soft Glow`).
- **Before / After Comparison**: Interactive split-screen slider (`\`) comparing the original unadjusted base image against the edited composition.
- **Multi-Layer Composition**: Add Text (with double-click inline editing), Shapes (`Rectangle`, `Ellipse`, `Triangle`, `Line`), and overlay Image layers with 8-point resize handles, a hold-and-drag rotation dial & canvas handle, and a 4-way move grip.
- **Layer Panel**: Drag-and-drop and button reordering, visibility toggle, layer lock, opacity slider, 8 blend modes, duplicate, and delete.
- **Unlimited Undo / Redo**: Labeled history stack with click-to-jump time travel in the History panel.
- **Export & Local Persistence**: Export to `PNG`, `JPG`, or `WebP` with quality and custom dimension scaling; save, thumbnail, reopen, and delete projects in **IndexedDB**.
- **Responsive Studio UI & Themes**: Dark and Light modes, retractable desktop/landscape right sidebar, and a collapsible bottom inspector navbar on mobile portrait.

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `V` | Select / Transform tool |
| `H` / `Space + Drag` | Pan canvas |
| `C` | Crop & Resize tool |
| `T` | Add Text layer |
| `R` | Add Shape layer |
| `A` | Adjustments panel |
| `\` | Toggle Before / After compare |
| `0` / `1` | Fit to screen / 100% zoom |
| `+` / `-` | Zoom in / out |
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Shift + Z` | Redo |
| `Ctrl/Cmd + S` | Save project to IndexedDB |
| `Ctrl/Cmd + E` | Export image |
| `Delete` / `Backspace` | Delete selected unlocked layer |
| `?` | Open shortcuts sheet |
