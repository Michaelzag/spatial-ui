# `@michaelzag/spatial-ui`

Shared Three.js + React 19 spatial UX primitives for interactive 3D web applications:

- **RTS/Map Camera Rig (`CameraRig`, `cameraMath`):** Left-drag horizontal pan (`target.y` locked), right-drag 3D orbit/tilt (never zooms), cursor-anchored scroll wheel zoom, touch pan/pinch, `WASD`/`Q`/`E`/Arrow programmatic controls, and frame-rate-independent exponential damping.
- **Persisted Camera Settings (`loadCameraSettings`, `saveCameraSettings`, `CameraSettingsSection`):** Clamped `localStorage` persistence + ready-made slider/toggle controls.
- **Zero-Rerender Hover Store (`createHoverStore`):** React 19 `useSyncExternalStore` pub/sub store so 60 FPS raycast hover never re-renders `<Canvas>` or `<App>`.
- **WebGL Safety Guards (`WebGLErrorBoundary`, `PostProcessBoundary`, `DrawingBufferSync`, `FrameCaptureBridge`):** 2D fallback boundary, Chromium GPU-pressure drawing-buffer sync, and clean post-processed frame capture with `preserveDrawingBuffer: false`.
- **Label Collision Solver (`resolveLabelCollisions`):** Priority-ordered 2D AABB multi-slot solver for floating screen-space HTML labels.
- **Accessible Controls & Screenshots (`NavPadPopover`, `captureSpatialScreenshot`):** On-screen camera nav pad and clipboard/PNG WebGL screenshot capture with camera-pose watermark.
- **Theme Presets (`COSMIC_THEME`, `STUDIO_THEME`, `applySpatialThemeVars`):** CSS variable + scene token presets so each app owns its own look and feel.
- **Playwright E2E Helpers (`@michaelzag/spatial-ui/testing`):** Zero-React, zero-Three helpers (`findOverlappingRects`, `waitAnimationFrames`).

## Documentation

| File | Purpose |
|---|---|
| [`AGENTS.md`](./AGENTS.md) | **Start here if you are an AI coding agent.** Adoption checklist, Tailwind/Vite setup, and non-negotiable WebGL/React 19 invariants. |
| [`docs/INTEGRATION-GUIDE.md`](./docs/INTEGRATION-GUIDE.md) | Copy-pasteable React 19 + Three.js integration recipes (camera rig, fly-to nonce, settings drawer, hover store, collision-free labels, screenshots). |
| [`docs/API-REFERENCE.md`](./docs/API-REFERENCE.md) | Exact TypeScript signatures, defaults, limits, `data-testid` selectors, and `window.__SPATIAL_CAM__` debug handle. |
| [`docs/TESTING-E2E.md`](./docs/TESTING-E2E.md) | Playwright WebGL invariant test recipes and headless SwiftShader configuration. |

## Peer Dependencies

- `react >= 19.0.0` and `react-dom >= 19.0.0`
- `@react-three/fiber >= 9.0.0`
- `three >= 0.170.0`
- `lucide-react >= 0.400.0`

## Install

### GitHub Release tarball (recommended — zero auth required)

```bash
npm install https://github.com/Michaelzag/spatial-ui/releases/download/v0.1.0/michaelzag-spatial-ui-0.1.0.tgz
```

Works in local dev, Dockerfiles (`npm ci`), and CI without any npm auth token, while preserving SHA-512 integrity in `package-lock.json`.

### GitHub Packages

Add to `.npmrc`:

```ini
@michaelzag:registry=https://npm.pkg.github.com
```

Then install:

```bash
npm install @michaelzag/spatial-ui
```

## Package Entrypoints

| Import Path | Contents |
|---|---|
| `@michaelzag/spatial-ui` | React components, hooks, camera math, guards, collision solver, theme helpers, types |
| `@michaelzag/spatial-ui/testing` | Playwright helpers (`findOverlappingRects`, `waitAnimationFrames`) — zero React/Three runtime deps |
| `@michaelzag/spatial-ui/styles.css` | `.spatial-glass` and `.spatial-glass-strong` utilities backed by `--spatial-*` CSS variables |

## Quick Start

```tsx
import '@michaelzag/spatial-ui/styles.css';
import { useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  CameraRig,
  DrawingBufferSync,
  FrameCaptureBridge,
  WebGLErrorBoundary,
  COSMIC_THEME,
  applySpatialThemeVars,
  loadCameraSettings,
  type CameraController,
  type CameraTarget,
} from '@michaelzag/spatial-ui';

applySpatialThemeVars(COSMIC_THEME);

export function SpatialViewport({ onFallback2D }: { onFallback2D: () => void }) {
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);
  const [cameraSettings] = useState(() => loadCameraSettings('myapp.camera.v1'));
  const controllerRef = useRef<CameraController | null>(null);
  const captureFrameRef = useRef<(() => Promise<string | null>) | null>(null);

  return (
    <WebGLErrorBoundary onFallback2D={onFallback2D}>
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 44, position: [0, 30, 50], near: 0.1, far: 1200 }}
        gl={{ antialias: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' }}
      >
        <DrawingBufferSync />
        <CameraRig
          cameraTarget={cameraTarget}
          reduceMotion={false}
          spatialMode="3d"
          cameraSettings={cameraSettings}
          onControllerReady={(ctrl) => {
            controllerRef.current = ctrl;
          }}
        />
        <FrameCaptureBridge
          onCaptureReady={(fn) => {
            captureFrameRef.current = fn;
          }}
        />
        {/* Your 3D scene components */}
      </Canvas>
    </WebGLErrorBoundary>
  );
}
```

## Development

```bash
npm test
npm run typecheck
npm run build
```

## License

MIT
