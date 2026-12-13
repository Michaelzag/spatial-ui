# API Reference — `@michaelzag/spatial-ui`

Exact reference of all exports across `@michaelzag/spatial-ui`, `@michaelzag/spatial-ui/testing`, and `@michaelzag/spatial-ui/styles.css`.

---

## Core Types (`@michaelzag/spatial-ui`)

```ts
type Vec3 = [number, number, number];
type SpatialMode = '2d' | '3d';

interface CameraControlSettings {
  zoomSpeed: number;
  panSpeed: number;
  rotateSpeed: number;
  dampingFactor: number;
  flySpeed: number;
  invertZoom: boolean;
  invertOrbit: boolean;
}

interface CameraLimits {
  fov: number;
  minPolar: number;
  maxPolar2D: number;
  maxPolar3D: number;
  minDist: number;
  maxDist: number;
}

interface CameraTarget {
  lookAt: Vec3;
  position: Vec3;
  nonce: number;
}

interface CameraController {
  pan: (rightDelta: number, forwardDelta: number) => void;
  rotate: (azimuthDelta: number, polarDelta: number) => void;
  zoom: (scaleFactor: number) => void;
  setPose: (position: Vec3, target: Vec3) => void;
  getState: () => { position: Vec3; target: Vec3 };
}

interface SpatialTheme {
  id: string;
  bgHex: string;
  fogHex: string;
  gridPrimaryHex: string;
  gridAccentHex: string;
  accentHex: string;
  glassBg: string;
  glassStrongBg: string;
  glassBorder: string;
}
```

---

## Camera Rig & Math

### `<CameraRig />`

| Prop | Type | Default | Description |
|---|---|---|---|
| `cameraTarget` | `CameraTarget \| null` | *(required)* | Triggers damped fly-to once per unique `nonce` |
| `reduceMotion` | `boolean` | *(required)* | Snaps immediately instead of damping/gliding |
| `controlsEnabled` | `boolean` | `true` | Set `false` while dragging 3D objects |
| `spatialMode` | `'2d' \| '3d'` | `'3d'` | Selects `maxPolar2D` vs `maxPolar3D` |
| `cameraSettings` | `CameraControlSettings` | `DEFAULT_CAMERA_SETTINGS` | Live sensitivity, damping, and invert flags |
| `limits` | `Partial<CameraLimits>` | `DEFAULT_CAMERA_LIMITS` | Distance, FOV, and polar angle clamps |
| `initialPosition` | `Vec3` | `[0, 30, 50]` | Initial camera position |
| `initialTarget` | `Vec3` | `[0, -0.5, 0]` | Initial orbit pivot |
| `globalHandleName` | `string` | `'__SPATIAL_CAM__'` | Additional `window[name]` debug handle (`window.__SPATIAL_CAM__` is always set) |
| `onControllerReady` | `(ctrl: CameraController \| null) => void` | `undefined` | Receives imperative controller on mount, `null` on unmount |

**`DEFAULT_CAMERA_LIMITS`:**
`{ fov: 44, minPolar: 0.14, maxPolar2D: Math.PI / 2 - 0.08, maxPolar3D: Math.PI - 0.18, minDist: 5, maxDist: 360 }`

### Pure Camera Math Functions

| Function | Signature | Purpose |
|---|---|---|
| `cartesianToSpherical` | `(position: Vec3, target: Vec3) => SphericalPose` | Converts camera/target pair to `{ radius, theta, phi }` |
| `sphericalToCartesian` | `(target: Vec3, radius: number, theta: number, phi: number) => Vec3` | Reconstructs world camera position from spherical pose |
| `shortestAngleDelta` | `(from: number, to: number) => number` | Shortest signed angle in `[-π, π]` |
| `dampExp` | `(current: number, goal: number, dampingFactor: number, deltaSec: number) => number` | Frame-rate-independent exponential damping |
| `computeWheelZoomScale` | `(deltaY: number, zoomSpeed: number, invertZoom: boolean) => number` | Multiplicative radius factor for a wheel tick |
| `computeCursorZoomTargetPull` | `(target: Vec3, hitPoint: Vec3, zoomScale: number, radius: number) => Vec3` | Pulls XZ pivot toward cursor floor hit when zooming in |
| `zoomStepFactor` | `(zoomSpeed: number, direction: 'in' \| 'out') => number` | Multiplicative zoom factor for `+`/`-` keys and buttons |

---

## Camera Settings Persistence

| Export | Value / Signature |
|---|---|
| `DEFAULT_CAMERA_SETTINGS` | `{ zoomSpeed: 1.0, panSpeed: 1.4, rotateSpeed: 1.1, dampingFactor: 0.14, flySpeed: 6.5, invertZoom: false, invertOrbit: false }` |
| `CAMERA_SETTINGS_LIMITS` | `zoomSpeed: 0.2..3.0 (0.05)`, `panSpeed: 0.3..3.5 (0.1)`, `rotateSpeed: 0.3..3.0 (0.1)`, `dampingFactor: 0.04..0.30 (0.01)`, `flySpeed: 2.0..12.0 (0.5)` |
| `clampCameraSettings` | `(partial, base = DEFAULT_CAMERA_SETTINGS) => CameraControlSettings` |
| `loadCameraSettings` | `(storageKey: string) => CameraControlSettings` |
| `saveCameraSettings` | `(storageKey: string, settings: CameraControlSettings) => void` |

---

## Zero-Rerender Hover Store

```ts
function createHoverStore<T extends Record<string, unknown>>(initial: T): HoverStore<T>

interface HoverStore<T extends Record<string, unknown>> {
  getSnapshot: () => T;
  subscribe: (listener: () => void) => () => void;
  set: (next: T) => void;          // shallow Object.is equality guard
  patch: (partial: Partial<T>) => void; // merges & emits only if changed
  clear: () => void;               // resets to initial snapshot
  useHoverStore: () => T;          // React 19 useSyncExternalStore hook
}
```

---

## WebGL Guards & Frame Capture

- **`<WebGLErrorBoundary onFallback2D title? message? fallbackLabel?>`:** Class ErrorBoundary around `<Canvas>` offering a 2D fallback button on WebGL initialization/render failure.
- **`<PostProcessBoundary>`:** Class ErrorBoundary around `<EffectComposer>` that returns `null` on failure so the base 3D scene keeps rendering.
- **`<DrawingBufferSync />`:** Mount inside `<Canvas>`. Detects Chromium `gl.drawingBufferWidth/Height` shrink relative to `canvas.width/height` (> 2px) and steps DPR down so the viewport stays 1:1.
- **`<FrameCaptureBridge onCaptureReady={(fn) => ...} />`:** Mount inside `<Canvas>`. Captures `gl.domElement.toDataURL('image/png')` at `useFrame` priority `2` (after `<EffectComposer>`).

---

## Screen-Space Label Collision Solver

```ts
function resolveLabelCollisions<T = unknown>(
  candidates: LabelCandidate<T>[],
  bounds: LabelViewportBounds,
  padPx?: number, // default: 4
): PlacedLabel<T>[]
```

- `LabelCandidate<T>`: `{ id: string; priority: number; width: number; height: number; slots: Array<[number, number]>; payload?: T }`
- `LabelViewportBounds`: `{ minX: number; maxX: number; minY: number; maxY: number }`
- `PlacedLabel<T>`: `{ id: string; x: number; y: number; width: number; height: number; payload?: T }`

Sorts candidates descending by `priority`, picks the first candidate slot completely inside `bounds` that does not collide with any previously placed label (including `padPx`), and drops candidates that cannot fit.

---

## Screenshots

```ts
function captureSpatialScreenshot(options: SpatialScreenshotOptions): Promise<void>

interface SpatialScreenshotOptions {
  appName: string;
  subtitleParts?: string[];
  cameraController: CameraController | null;
  captureFrame: (() => Promise<string | null>) | null;
  filenamePrefix?: string;
  forceDownload?: boolean; // default false: copies to clipboard first, falls back to PNG download
  onToast: (text: string, color: string) => void;
}
```

Stamps a compact bottom-left watermark (`appName · subtitleParts · cam [x,y,z] → [tx,ty,tz] · HH:MM AM/PM ET`).

---

## HUD Components

- **`<NavPadPopover controller hasInspector? rightOffsetClass? glassClass? onReset onClose />`:** Accessible pan/rotate/tilt/reset pad. Defaults: `hasInspector = false`, `rightOffsetClass = 'right-[416px]'`, `glassClass = 'spatial-glass-strong'`.
- **`<CameraSettingsSection settings onChange accentClass? activeToggleClass? />`:** Renders the `"Camera & Mouse"` section with all 5 sliders and 2 toggles.
- **`<SliderRow label hint? value min max step readout testId accentClass? onChange />`:** Reusable labeled range input.
- **`<ToggleRow label hint? checked testId activeClass? onChange />`:** Reusable `role="switch"` toggle button.

---

## Theme Presets & CSS (`@michaelzag/spatial-ui/styles.css`)

- `COSMIC_THEME` (`id: 'cosmic'`, deep indigo/cyan/violet palette)
- `STUDIO_THEME` (`id: 'studio'`, slate/emerald/amber palette)
- `applySpatialThemeVars(theme: SpatialTheme, target?: HTMLElement): void`
- CSS classes from `@michaelzag/spatial-ui/styles.css`: `.spatial-glass`, `.spatial-glass-strong`.

---

## Playwright Helpers (`@michaelzag/spatial-ui/testing`)

Zero React/Three dependencies — safe to import directly inside Playwright `.spec.ts` files:

- `findOverlappingRects(rects: RectMetric[], minOverlapPx = 2): Array<[string, string]>`
- `waitAnimationFrames(page, count = 3): Promise<void>`

---

## DOM & Debug Hooks (`data-testid` & `window` Globals)

| Hook | Location | Purpose |
|---|---|---|
| `window.__SPATIAL_CAM__` | `CameraRig` | Live `CameraController` (`getState`, `setPose`, `pan`, `rotate`, `zoom`) |
| `data-testid="camera-nav-pad"` | `NavPadPopover` | Root container (`role="region"`) |
| `data-testid="cam-rotate-left"` / `"cam-rotate-right"` | `NavPadPopover` | Azimuth rotate buttons |
| `data-testid="cam-pan-up"` / `"cam-pan-down"` / `"cam-pan-left"` / `"cam-pan-right"` | `NavPadPopover` | Horizontal pan buttons |
| `data-testid="cam-tilt-up"` / `"cam-tilt-down"` | `NavPadPopover` | Polar tilt buttons |
| `data-testid="cam-reset"` | `NavPadPopover` | Reset view button |
| `data-testid="setting-zoom-speed"` | `CameraSettingsSection` | Zoom sensitivity slider |
| `data-testid="setting-pan-speed"` | `CameraSettingsSection` | Pan speed slider |
| `data-testid="setting-rotate-speed"` | `CameraSettingsSection` | Orbit/rotate speed slider |
| `data-testid="setting-damping"` | `CameraSettingsSection` | Camera smoothing slider |
| `data-testid="setting-fly-speed"` | `CameraSettingsSection` | Fly-to speed slider |
| `data-testid="setting-invert-zoom"` | `CameraSettingsSection` | Invert scroll zoom switch |
| `data-testid="setting-invert-orbit"` | `CameraSettingsSection` | Invert orbit switch |
