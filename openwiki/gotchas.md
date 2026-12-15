# Gotchas — `@michaelzag/spatial-ui`

## 1. Tailwind Must Scan `node_modules/@michaelzag/spatial-ui/dist`
`NavPadPopover`, `CameraSettingsSection`, `SliderRow`, `ToggleRow`, and `WebGLErrorBoundary` emit Tailwind utility classes. If the consuming app does not configure Tailwind to scan `node_modules/@michaelzag/spatial-ui/dist` (`@source` in Tailwind v4 or `content` in Tailwind v3), those components render unstyled.

## 2. Never Mount `<OrbitControls>` Alongside `<CameraRig>`
`CameraRig` binds native pointer, wheel, and touch listeners directly on `gl.domElement`. Mounting `@react-three/drei`'s `<OrbitControls>` creates competing camera writers, jitter, and broken right-drag orbit invariants.

## 3. Never Allocate `CameraTarget` Inline with `nonce: Date.now()`
`CameraRig` triggers a fly-to once per unique `cameraTarget.nonce`. Allocating a fresh nonce on every render causes `CameraRig` to restart fly-to animations continuously and fight user drags. Keep a monotonic `nonceRef` and increment it only on explicit jump/focus/reset actions.

## 4. Never Use `@react-three/drei` `<Html>` Portals Inside `<Canvas>`
`<Html>` triggers React 19 unmount/portal bugs and degrades frame rate at scale. Project 3D anchors to 2D screen coordinates, run `resolveLabelCollisions`, and render plain HTML overlays outside `<Canvas>`.

## 5. Never Subscribe to `createHoverStore` Inside `<Canvas>` or `<App>`
Subscribing to `hoverStore.useHoverStore()` in a parent of `<Canvas>` defeats the zero-rerender guarantee and re-renders the 3D scene on every pointer move. Subscribe only inside leaf HUD tooltip/preview components outside `<Canvas>`.

## 6. Explicit `.js` Extensions on Relative Imports in `src/`
Because `"type": "module"` is set in `package.json`, Node/Vitest ESM resolution in downstream packages fails if relative imports inside `src/` omit the `.js` extension (note: verify existing files like `src/hud/NavPadPopover.tsx` and `src/lib/screenshot.ts` when editing, and always use `.js` on relative value imports).

## 7. Headless Chromium / SwiftShader CI Timing
On headless SwiftShader CI runners, `requestAnimationFrame` can take 100–300ms per frame. Use `expect.poll(...)` or `waitForFunction(...)` after async updates rather than fixed tiny frame counts, and keep `<DrawingBufferSync />` mounted so Chromium GPU-memory-pressure buffer shrinks automatically step DPR down.
