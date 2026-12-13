# `@michaelzag/spatial-ui`

Shared Three.js + React 19 spatial UX primitives for interactive 3D web apps:

- **RTS/Map Camera Rig (`CameraRig`, `cameraMath`):** Left-drag horizontal pan, right-drag 3D orbit/tilt, wheel cursor-anchored zoom, drag-safe click selection, `WASD`/`Q`/`E`/`Shift+Arrows` keyboard navigation, and smooth exponential damping.
- **Camera Settings (`loadCameraSettings`, `saveCameraSettings`, `CameraSettingsSection`):** Versioned `localStorage` persistence with sliders for zoom, pan, rotate sensitivity, invert toggles, and cursor-anchored zoom.
- **Zero-Rerender Hover Store (`createHoverStore`):** External pub/sub store for 60 FPS raycast hover state without re-rendering the `<Canvas>` tree.
- **WebGL Guards (`WebGLErrorBoundary`, `PostProcessBoundary`, `DrawingBufferSync`, `FrameCaptureBridge`):** Protects against Chromium drawing-buffer shrink under GPU memory pressure and captures live post-processed frames cleanly with `preserveDrawingBuffer: false`.
- **Label Collision Solver (`resolveLabelCollisions`):** Priority-ordered 2D screen-space collision avoidance for floating 3D labels.
- **Accessible Controls (`NavPadPopover`, `captureSpatialScreenshot`):** On-screen camera navigation pad and hi-res WebGL screenshot utility.
- **Theme Presets (`COSMIC_THEME`, `STUDIO_THEME`, `applySpatialThemeVars`):** CSS variable + scene palette separation so each app owns its own look and feel.
- **Playwright Testing Helpers (`@michaelzag/spatial-ui/testing`):** Zero-React helpers (`findOverlappingRects`, `waitAnimationFrames`).

## Install

### GitHub Release tarball (zero auth required)

```bash
npm install https://github.com/Michaelzag/spatial-ui/releases/download/v0.1.0/michaelzag-spatial-ui-0.1.0.tgz
```

### GitHub Packages

Add to `.npmrc`:

```ini
@michaelzag:registry=https://npm.pkg.github.com
```

Then install:

```bash
npm install @michaelzag/spatial-ui
```

## Development

```bash
npm test
npm run typecheck
npm run build
```

## License

MIT
