# LoopTile

Browser-based generator for seamlessly tiling and looping animated GIFs. Water, lava, caustics, plasma — powered by WebGL 2 shaders.

**[Live Demo](https://looptile.vercel.app/)**

![LoopTile screenshot](screenshot.png)

## Examples

<p align="center">
  <img src="water.gif" alt="Water caustics" width="256">
  <img src="lava.gif" alt="Lava flow" width="256">
</p>

## Features

- **Procedural noise modes** — Simplex, Worley (Voronoi), Caustics, and Ridged noise
- **Seamless tiling** — Output tiles perfectly in all directions via 4D torus mapping
- **Seamless looping** — Animations loop without any visible seam
- **Texture distortion mode** — Upload your own texture and apply animated noise-based distortion
- **Directional flow** — Add scrolling motion that preserves tiling
- **Customizable color gradients** — 5-stop gradient with presets (ocean, lava, acid, plasma, etc.)
- **Adjustable parameters** — Scale, speed, octaves, lacunarity, persistence, distortion, brightness, contrast
- **GIF export** — Configurable resolution (32-2048px), frame count, and FPS
- **MP4 / WebM video export** — High-quality video via browser MediaRecorder API
- **Spritesheet export** — PNG spritesheet for game engines
- **8 built-in presets** — Ocean Caustics, Shallow Water, Deep Ocean, Lava Flow, Acid Pool, Dark Water, Magma, Plasma
- **Responsive UI** — Collapsible controls panel, mobile-friendly

## Getting Started

This is a static web app with no build step. It uses ES modules, so it must be served over HTTP (not opened as a local file).

### Option 1: Python (built-in)

```bash
python -m http.server 8000
```

Then open http://localhost:8000

### Option 2: Node.js (npx)

```bash
npx serve
```

### Option 3: VS Code

Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension, then right-click `index.html` and select **Open with Live Server**.

## Usage

1. Pick a **preset** from the dropdown, or tweak parameters manually
2. Switch between **Procedural** and **Texture** mode
3. Toggle **Show Tiled (2x2)** to preview how the output tiles
4. Set output **size**, **frame count**, and **FPS** under Output
5. Click **Export GIF**, **Export Spritesheet**, **Export MP4**, or **Export WebM**

## Project Structure

```
index.html       — UI and styles
app.js           — Application logic and control binding
renderer.js      — WebGL 2 renderer
shaders.js       — GLSL 300 ES vertex/fragment shaders
presets.js       — Built-in parameter presets
gif-export.js    — GIF, video, and spritesheet export
lib/gif.js       — gif.js library
lib/gif.worker.js— gif.js web worker
```

## Requirements

- A modern browser with **WebGL 2** support (Chrome, Firefox, Edge, Safari 15+)
- **Video export**: WebM works in Chrome/Firefox/Edge. MP4 works in Chrome 126+ and Safari.

## License

[MIT](LICENSE)
