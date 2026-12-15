# UI Guide — `@michaelzag/spatial-ui`

`@michaelzag/spatial-ui` provides the universal 3D interaction grammar and reusable HUD components shared by 3D ERP applications (ADR-0069).

## Universal 3D Controls (`CameraRig`)

`CameraRig` attaches native pointer, wheel, and touch listeners directly to `gl.domElement` (`touchAction = 'none'`) and applies frame-rate-independent exponential damping (`dampExp`):

| Input | Action | Notes |
|---|---|---|
| Left-drag (or 1-finger touch) | Horizontal XZ pan | `target.y` stays locked so the camera never drifts into the sky |
| Right-drag (or `Shift`/`Ctrl`/`Meta` + left-drag) | Spherical 3D orbit/tilt | Wheel events are suppressed while right button is held so orbit never zooms |
| `Shift`/`Ctrl`/`Meta` + right-drag | Horizontal XZ pan | Alternate pan chord |
| Scroll wheel (or 2-finger pinch) | Smooth zoom | Zooming in pulls the XZ pivot toward the cursor's floor-plane intersection (`computeCursorZoomTargetPull`) |
| Middle-drag | Vertical dolly zoom | Scaled by `zoomSpeed * 0.45` |
| `controlsEnabled={false}` | Pauses camera gestures | Required while dragging 3D objects in the scene |

`CameraRig` also registers a `CameraController` (`pan`, `rotate`, `zoom`, `setPose`, `getState`) via `onControllerReady` and exposes `window.__SPATIAL_CAM__` (plus optional `globalHandleName`) for keyboard wiring, `NavPadPopover`, and Playwright tests.

## Reusable HUD Components & `data-testid` Hooks

### `NavPadPopover`
Floating accessible pan/rotate/tilt/reset pad (`role="region"`, `data-testid="camera-nav-pad"`).
- Shifts left by `rightOffsetClass` (default `right-[416px]`) when `hasInspector` is true so it does not collide with right-side inspector drawers.
- Buttons: `cam-rotate-left`, `cam-rotate-right`, `cam-pan-up`, `cam-pan-down`, `cam-pan-left`, `cam-pan-right`, `cam-tilt-up`, `cam-tilt-down`, `cam-reset`.

### `CameraSettingsSection`, `SliderRow`, and `ToggleRow`
Drop-in `"Camera & Mouse"` section for a non-blocking settings drawer, backed by `CAMERA_SETTINGS_LIMITS`:
- Sliders: `setting-zoom-speed` (`0.2..3.0`), `setting-pan-speed` (`0.3..3.5`), `setting-rotate-speed` (`0.3..3.0`), `setting-damping` (`0.04..0.30`), `setting-fly-speed` (`2.0..12.0`).
- Switches (`role="switch"`): `setting-invert-zoom`, `setting-invert-orbit`.

### `WebGLErrorBoundary` & Screenshots
- `WebGLErrorBoundary` catches WebGL initialization/render crashes and renders a centered `.spatial-glass` card with a button calling `onFallback2D`.
- `captureSpatialScreenshot` captures the rendered `<Canvas>` via `FrameCaptureBridge`, stamps a bottom-left watermark (`appName · subtitleParts · cam [x,y,z] → [tx,ty,tz] · HH:MM AM/PM ET`), copies PNG to the clipboard by default, and falls back to downloading `<slug>-YYYYMMDD-HHMMSS.png` (or downloads directly when `forceDownload` is true).

## Theme Presets

`applySpatialThemeVars(theme)` writes `--spatial-bg`, `--spatial-accent`, `--spatial-glass-bg`, `--spatial-glass-strong-bg`, and `--spatial-glass-border` onto `document.documentElement`:
- `COSMIC_THEME` (`id: 'cosmic'`): deep indigo/cyan/violet palette (used by `nebula`).
- `STUDIO_THEME` (`id: 'studio'`): slate/emerald/amber palette (used by `universe`).
