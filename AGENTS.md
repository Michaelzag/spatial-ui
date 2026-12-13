# Agent Instructions — `@michaelzag/spatial-ui`

Read this file before integrating `@michaelzag/spatial-ui` into a 3D React 19 app or editing this repository.

For copy-pasteable recipes see [`docs/INTEGRATION-GUIDE.md`](./docs/INTEGRATION-GUIDE.md); for exact signatures and `data-testid` hooks see [`docs/API-REFERENCE.md`](./docs/API-REFERENCE.md); for Playwright WebGL tests see [`docs/TESTING-E2E.md`](./docs/TESTING-E2E.md).

---

## Adopting `@michaelzag/spatial-ui` in a New or Existing App

Follow this checklist in order:

1. **Install via the pinned GitHub Release `.tgz`** (no `.npmrc` or auth tokens needed in local dev, CI, or Dockerfiles):
   ```bash
   npm install https://github.com/Michaelzag/spatial-ui/releases/download/v0.1.0/michaelzag-spatial-ui-0.1.0.tgz
   ```
2. **Import the shared CSS once** in your app entrypoint (`main.tsx` or `index.css`):
   ```ts
   import '@michaelzag/spatial-ui/styles.css';
   ```
3. **Ensure Tailwind scans the package's compiled `dist/` directory.**
   `NavPadPopover`, `CameraSettingsSection`, `SliderRow`, `ToggleRow`, and `WebGLErrorBoundary` use Tailwind utility classes (`rounded-xl`, `bg-slate-900/80`, `grid-cols-3`, etc.). If Tailwind does not scan `node_modules/@michaelzag/spatial-ui/dist`, those components will render unstyled.
   - **Tailwind v4** (in your main CSS file after `@import "tailwindcss";`):
     ```css
     @source "../node_modules/@michaelzag/spatial-ui/dist";
     ```
   - **Tailwind v3** (in `tailwind.config.*`):
     ```js
     content: ['./index.html', './src/**/*.{ts,tsx}', './node_modules/@michaelzag/spatial-ui/dist/**/*.js']
     ```
4. **Apply a theme preset** (or your own `SpatialTheme`) on startup with `applySpatialThemeVars(COSMIC_THEME)` or `applySpatialThemeVars(STUDIO_THEME)`.
5. **Split Three.js into its own Vite chunk** (`vite.config.ts`) so the main app bundle stays small and lazy views load fast:
   ```ts
   build: {
     rollupOptions: {
       output: {
         manualChunks: {
           'vendor-react': ['react', 'react-dom'],
           'vendor-3d': ['three', '@react-three/fiber', '@react-three/drei'],
           'vendor-icons': ['lucide-react'],
         },
       },
     },
   }
   ```
6. **Mount `<Canvas>` with all four guards:**
   - Outer: `<WebGLErrorBoundary onFallback2D={...}>`
   - Inner: `<DrawingBufferSync />`, `<CameraRig ... />`, and `<FrameCaptureBridge onCaptureReady={...} />`
   - Around `<EffectComposer>` (if using post-processing): `<PostProcessBoundary>`
7. **Wire persisted camera settings** using `loadCameraSettings(storageKey)` / `saveCameraSettings(storageKey, next)` and render `<CameraSettingsSection />` inside a non-blocking settings drawer.
8. **Isolate hover state** with `createHoverStore(...)` so pointer-over events never re-render `<Canvas>` or `<App>`.
9. **Add a Playwright WebGL invariant test suite** importing `@michaelzag/spatial-ui/testing` (see [`docs/TESTING-E2E.md`](./docs/TESTING-E2E.md)).

---

## Non-Negotiable Invariants & Common Pitfalls

1. **Never use `@react-three/drei` `<Html>` portals inside `<Canvas>`.**
   `<Html>` triggers React 19 unmount/portal bugs and hurts frame rate at scale. Instead, project 3D coordinates to 2D screen pixels, pass candidates through `resolveLabelCollisions(candidates, bounds, padPx)`, and render plain HTML elements in an overlay layer outside `<Canvas>`.
2. **Never put transient 3D hover state in React state on `<App>` or `<Canvas>`.**
   Updating React state on `onPointerOver` re-renders the entire scene graph on every mouse movement. Always write hover state to a module-level `createHoverStore(...)` and subscribe via `.useHoverStore()` only inside the leaf HUD tooltip/preview component.
3. **Never mount `<OrbitControls>` alongside `<CameraRig>`.**
   `CameraRig` attaches its own native pointer, wheel, and touch listeners directly to `gl.domElement`:
   - Left-drag (or 1-finger touch): horizontal pan with `target.y` locked.
   - Right-drag (or `Shift`/`Ctrl`/`Meta` + left-drag): pure spherical 3D orbit/tilt (wheel events are suppressed while rotating).
   - Wheel (or 2-finger pinch): smooth cursor-anchored zoom.
   - Middle-drag: dolly zoom.
   Adding `<OrbitControls>` creates competing camera writers and jitter.
4. **Always use a monotonic `nonce` for `CameraTarget` fly-to requests.**
   `CameraRig` triggers a fly-to at most once per `cameraTarget.nonce`. Do not pass a newly allocated `{ lookAt, position, nonce: Date.now() }` inline in JSX on every render or the camera will fight user drags. Increment `nonce` only when an explicit jump/focus action occurs.
5. **Pause `CameraRig` during custom 3D object dragging.**
   Pass `controlsEnabled={!isDraggingObject}` while dragging an item in 3D space so left-drag moves the object instead of panning the map.
6. **GPU & React memory hygiene.**
   - Share singleton `THREE.BufferGeometry` instances across meshes and pass `dispose={null}` so unmounting one mesh does not dispose geometry still used by siblings.
   - Dispose custom `ShaderMaterial`, `CanvasTexture`, and `DataTexture` instances explicitly in `useEffect` cleanup.
   - Wrap `<Canvas>` and heavy scene subtrees in `React.memo`.
   - Use `THREE.InstancedMesh` once active rendered objects exceed ~250.
7. **Screenshots with post-processing.**
   Keep `gl={{ preserveDrawingBuffer: false }}` for performance and mount `<FrameCaptureBridge />` inside `<Canvas>`. It captures `gl.domElement.toDataURL('image/png')` at `useFrame` priority `2` (immediately after `<EffectComposer>` at priority `1`), before the swapchain clears the buffer.

---

## Contributing to This Repository (`spatial-ui`)

- **Explicit `.js` extensions on all relative imports in `src/`:** Node/Vitest ESM resolution in downstream packages fails without `.js` on relative imports (`import { dampExp } from './cameraMath.js'`).
- **Keep the kit domain-agnostic:** No app-specific names, CSS classes, URLs, or business logic. Expose styling customization via props (`glassClass`, `accentClass`, `activeToggleClass`) or `SpatialTheme` tokens.
- **Keep `@michaelzag/spatial-ui/testing` zero-dependency:** `src/testing/e2eHelpers.ts` must never import `react`, `three`, or `@react-three/fiber` so Playwright Node workers can import it directly.
- **Verify before committing:**
  ```bash
  npm test
  npm run typecheck
  npm run build
  ```
