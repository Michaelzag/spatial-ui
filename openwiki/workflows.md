# Workflows — `@michaelzag/spatial-ui`

## 1. Adopting `@michaelzag/spatial-ui` in a 3D ERP App

1. **Install the pinned GitHub Release tarball** (no `.npmrc` or auth token needed in local dev, CI, or Dockerfiles):
   ```bash
   npm install https://github.com/Michaelzag/spatial-ui/releases/download/v0.1.0/michaelzag-spatial-ui-0.1.0.tgz
   ```
2. **Import styles and apply a theme once** in the app entrypoint:
   ```ts
   import '@michaelzag/spatial-ui/styles.css';
   import { COSMIC_THEME, applySpatialThemeVars } from '@michaelzag/spatial-ui';
   applySpatialThemeVars(COSMIC_THEME);
   ```
3. **Configure Tailwind to scan `node_modules/@michaelzag/spatial-ui/dist`** (`@source "../node_modules/@michaelzag/spatial-ui/dist";` in Tailwind v4, or add `./node_modules/@michaelzag/spatial-ui/dist/**/*.js` to `content` in Tailwind v3).
4. **Mount the four WebGL guards** around/inside `<Canvas>`:
   - Outer: `<WebGLErrorBoundary onFallback2D={...}>`
   - Inner: `<DrawingBufferSync />`, `<CameraRig ... />`, and `<FrameCaptureBridge onCaptureReady={...} />`
   - Around `<EffectComposer>` (if post-processing is used): `<PostProcessBoundary>`
5. **Isolate hover state** with a module-level `createHoverStore(...)` and subscribe via `.useHoverStore()` only in leaf HUD tooltip components outside `<Canvas>`.
6. **Project screen-space labels outside `<Canvas>`** using `resolveLabelCollisions(candidates, bounds, padPx)` instead of `@react-three/drei` `<Html>` portals.
7. **Wire Playwright E2E WebGL invariant tests** importing `findOverlappingRects` and `waitAnimationFrames` from `@michaelzag/spatial-ui/testing` with Angle + SwiftShader Chromium flags.

## 2. Local Development & Verification

```bash
npm ci
npm test          # vitest run (cameraMath, cameraSettings, collision, createHoverStore)
npm run typecheck # tsc --noEmit
npm run build     # cleans dist/, runs tsc -p tsconfig.build.json, copies src/theme/spatial.css
```

## 3. Releasing a New Version

1. Bump `version` in `package.json` and update lockfile (`npm install --package-lock-only`), then merge to `main`.
2. Tag `v<major>.<minor>.<patch>` and push the tag.
3. `.github/workflows/ci.yml` runs on `[self-hosted, michaelzag]`:
   - `test` job runs `npm ci`, `npm test`, `npm run typecheck`, `npm run build`.
   - `release` job packs `npm pack`, creates the GitHub Release with the `.tgz` asset, and publishes to GitHub Packages (`https://npm.pkg.github.com`).
4. Consuming apps (`nebula`, `universe`) update their pinned release `.tgz` URL in `web/package.json` and refresh `package-lock.json`.
