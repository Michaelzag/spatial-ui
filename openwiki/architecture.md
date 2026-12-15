# Architecture — `@michaelzag/spatial-ui`

`@michaelzag/spatial-ui` is a zero-backend, ESM-only TypeScript library compiled with `tsc -p tsconfig.build.json` into `dist/` with `.d.ts` declarations and source maps.

## Module Layout

| Path | Responsibility | Runtime Dependencies |
|---|---|---|
| `src/types.ts` | Core contracts (`Vec3`, `SpatialMode`, `CameraControlSettings`, `CameraLimits`, `CameraTarget`, `CameraController`, `SpatialTheme`) | Type-only |
| `src/camera/cameraMath.ts` | Pure spherical/Cartesian math, `shortestAngleDelta`, `dampExp`, `computeWheelZoomScale`, `computeCursorZoomTargetPull`, `zoomStepFactor` | None |
| `src/camera/CameraRig.tsx` | R3F camera rig, native DOM pointer/wheel/touch handlers, monotonic-nonce fly-to, `useFrame` damping loop, `window.__SPATIAL_CAM__` debug handle | `react`, `@react-three/fiber`, `three` |
| `src/settings/cameraSettings.ts` | `DEFAULT_CAMERA_SETTINGS`, `CAMERA_SETTINGS_LIMITS`, `clampCameraSettings`, `loadCameraSettings`, `saveCameraSettings` (`localStorage`) | None (browser `localStorage` guarded) |
| `src/state/createHoverStore.ts` | External store factory backed by React 19 `useSyncExternalStore` with shallow `Object.is` equality checks | `react` |
| `src/scene/guards.tsx` | `WebGLErrorBoundary`, `PostProcessBoundary`, `DrawingBufferSync`, `FrameCaptureBridge` (`useFrame` priority `2`) | `react`, `@react-three/fiber` |
| `src/scene/collision.ts` | Priority-sorted 2D AABB multi-slot solver (`resolveLabelCollisions`) | None |
| `src/lib/screenshot.ts` | Offscreen 2D canvas compositor, US Eastern timestamp + camera-pose watermark, clipboard-first PNG export with download fallback | Browser Canvas/Clipboard APIs |
| `src/hud/NavPadPopover.tsx` | Accessible on-screen pan/rotate/tilt/reset popover | `react`, `lucide-react` |
| `src/hud/CameraSettingsSection.tsx` | `CameraSettingsSection`, `SliderRow`, `ToggleRow` | `react` |
| `src/theme/spatialTheme.ts` & `spatial.css` | `COSMIC_THEME`, `STUDIO_THEME`, `applySpatialThemeVars`, `.spatial-glass`, `.spatial-glass-strong` | Browser DOM CSS vars |
| `src/testing/e2eHelpers.ts` | `findOverlappingRects`, `waitAnimationFrames` exported via `@michaelzag/spatial-ui/testing` | **None** (strictly zero React/Three) |

## Architectural Invariants

- **Strict React/Three isolation for testing:** `src/testing/e2eHelpers.ts` has zero runtime imports so Playwright Node workers can import `@michaelzag/spatial-ui/testing` without bundling React or Three.js.
- **No backend or auth coupling:** The kit makes zero network requests, holds no credentials, and reads/writes only browser `localStorage` under caller-supplied keys.
- **No external state manager dependency:** `createHoverStore` uses React 19's built-in `useSyncExternalStore`, avoiding Zustand/Redux coupling in consuming apps.
- **Frame-capture timing contract:** `FrameCaptureBridge` registers its `useFrame` callback at priority `2` so it reads `gl.domElement.toDataURL('image/png')` immediately after `@react-three/postprocessing`'s `<EffectComposer>` (priority `1`) and before the browser clears the swapchain (`preserveDrawingBuffer: false`).
