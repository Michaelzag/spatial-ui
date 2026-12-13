# Integration Guide — `@michaelzag/spatial-ui`

Copy-pasteable React 19 + TypeScript patterns for wiring every primitive in `@michaelzag/spatial-ui`.

---

## 1. Theme & Glass Surfaces

Import `@michaelzag/spatial-ui/styles.css` once at app startup and apply a theme preset (or your own `SpatialTheme` object):

```ts
import '@michaelzag/spatial-ui/styles.css';
import {
  COSMIC_THEME,
  STUDIO_THEME,
  applySpatialThemeVars,
  type SpatialTheme,
} from '@michaelzag/spatial-ui';

// Use a built-in preset:
applySpatialThemeVars(COSMIC_THEME); // or STUDIO_THEME

// Or define a custom theme:
const MY_THEME: SpatialTheme = {
  id: 'my-theme',
  bgHex: '#060a14',
  fogHex: '#060a14',
  gridPrimaryHex: '#38bdf8',
  gridAccentHex: '#6366f1',
  accentHex: '#818cf8',
  glassBg: 'rgba(10, 16, 30, 0.80)',
  glassStrongBg: 'rgba(6, 11, 22, 0.92)',
  glassBorder: 'rgba(148, 163, 184, 0.18)',
};
applySpatialThemeVars(MY_THEME);
```

This sets `--spatial-bg`, `--spatial-accent`, `--spatial-glass-bg`, `--spatial-glass-strong-bg`, and `--spatial-glass-border` on `document.documentElement`, powering `.spatial-glass` and `.spatial-glass-strong`.

> **Tailwind reminder:** Configure Tailwind to scan `node_modules/@michaelzag/spatial-ui/dist` (`@source "../node_modules/@michaelzag/spatial-ui/dist";` in Tailwind v4, or add it to `content` in Tailwind v3) so utility classes inside `NavPadPopover` and `CameraSettingsSection` are preserved.

---

## 2. RTS/Map `CameraRig`, Fly-To Nonce & Keyboard Controls

`CameraRig` owns mouse, wheel, and touch navigation directly. Pass a `CameraTarget` with a monotonically increasing `nonce` whenever you want to fly to a point, and keep a ref to `CameraController` for keyboard shortcuts and `NavPadPopover`:

```tsx
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CameraRig,
  NavPadPopover,
  zoomStepFactor,
  type CameraControlSettings,
  type CameraController,
  type CameraTarget,
  type SpatialMode,
  type Vec3,
} from '@michaelzag/spatial-ui';

export function useSpatialCamera(cameraSettings: CameraControlSettings) {
  const controllerRef = useRef<CameraController | null>(null);
  const nonceRef = useRef(0);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);

  const flyTo = useCallback((lookAt: Vec3, position: Vec3) => {
    nonceRef.current += 1;
    setCameraTarget({ lookAt, position, nonce: nonceRef.current });
  }, []);

  const resetView = useCallback(() => {
    flyTo([0, -0.5, 0], [0, 30, 50]);
  }, [flyTo]);

  // Keyboard navigation: WASD / Arrows pan, Q/E rotate, Shift+Up/Down tilt, +/- zoom, R reset
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const ctrl = controllerRef.current;
      if (!ctrl) return;

      const panStep = 4 * cameraSettings.panSpeed;
      const rotStep = 0.18 * cameraSettings.rotateSpeed;
      const sign = cameraSettings.invertOrbit ? -1 : 1;

      if (e.key === 'w' || (!e.shiftKey && e.key === 'ArrowUp')) ctrl.pan(0, panStep);
      else if (e.key === 's' || (!e.shiftKey && e.key === 'ArrowDown')) ctrl.pan(0, -panStep);
      else if (e.key === 'a' || (!e.shiftKey && e.key === 'ArrowLeft')) ctrl.pan(-panStep, 0);
      else if (e.key === 'd' || (!e.shiftKey && e.key === 'ArrowRight')) ctrl.pan(panStep, 0);
      else if (e.key === 'q') ctrl.rotate(rotStep * sign, 0);
      else if (e.key === 'e') ctrl.rotate(-rotStep * sign, 0);
      else if (e.shiftKey && e.key === 'ArrowUp') ctrl.rotate(0, -rotStep * sign);
      else if (e.shiftKey && e.key === 'ArrowDown') ctrl.rotate(0, rotStep * sign);
      else if (e.key === '+' || e.key === '=') ctrl.zoom(zoomStepFactor(cameraSettings.zoomSpeed, 'in'));
      else if (e.key === '-') ctrl.zoom(zoomStepFactor(cameraSettings.zoomSpeed, 'out'));
      else if (e.key === 'r' || e.key === 'R') resetView();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cameraSettings, resetView]);

  return { controllerRef, cameraTarget, flyTo, resetView };
}
```

Mount `<NavPadPopover />` outside `<Canvas>` so keyboard/accessibility users and automated tests have on-screen controls:

```tsx
{showNavPad && (
  <NavPadPopover
    controller={controllerRef.current}
    hasInspector={Boolean(selectedId)}
    onReset={resetView}
    onClose={() => setShowNavPad(false)}
  />
)}
```

- Pass `spatialMode="2d"` to clamp polar tilt above the floor plane (`maxPolar2D`), or `spatialMode="3d"` to allow full 3D orbital tilt (`maxPolar3D`).
- Pass `controlsEnabled={false}` while dragging a 3D object so pointer drags don't pan the camera.

---

## 3. Persisted Camera Settings Drawer

Compose `CameraControlSettings` with your app's own settings, persist via `loadCameraSettings` / `saveCameraSettings` (or `clampCameraSettings` for a combined object), and drop `<CameraSettingsSection />` into your drawer:

```tsx
import { useState } from 'react';
import {
  CameraSettingsSection,
  DEFAULT_CAMERA_SETTINGS,
  SliderRow,
  ToggleRow,
  loadCameraSettings,
  saveCameraSettings,
  type CameraControlSettings,
} from '@michaelzag/spatial-ui';

const STORAGE_KEY = 'myapp.cameraSettings.v1';

export function SettingsDrawer({
  reduceMotion,
  onReduceMotionChange,
}: {
  reduceMotion: boolean;
  onReduceMotionChange: (next: boolean) => void;
}) {
  const [camera, setCamera] = useState<CameraControlSettings>(() => loadCameraSettings(STORAGE_KEY));

  const updateCamera = (patch: Partial<CameraControlSettings>) => {
    setCamera((prev) => {
      const next = { ...prev, ...patch };
      saveCameraSettings(STORAGE_KEY, next);
      return next;
    });
  };

  return (
    <aside className="spatial-glass-strong fixed right-4 top-16 z-30 w-80 space-y-4 rounded-xl p-4">
      <CameraSettingsSection settings={camera} onChange={updateCamera} />

      <section className="space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
          Display
        </div>
        <div className="rounded-xl border border-white/10 bg-slate-900/55 p-3">
          <ToggleRow
            label="Reduce Motion"
            hint="Disable camera glide and continuous animations"
            checked={reduceMotion}
            testId="setting-reduce-motion"
            onChange={onReduceMotionChange}
          />
        </div>
      </section>

      <button
        type="button"
        onClick={() => updateCamera(DEFAULT_CAMERA_SETTINGS)}
        className="w-full rounded-lg border border-white/10 py-1.5 text-xs text-slate-300 hover:bg-white/10"
      >
        Reset Defaults
      </button>
    </aside>
  );
}
```

---

## 4. Zero-Rerender Hover Store

Create one module-level store per app. Mutate it directly from Three.js pointer handlers, and subscribe only inside the floating preview component:

```ts
// src/state/hoverStore.ts
import { createHoverStore } from '@michaelzag/spatial-ui';

export interface AppHoverState extends Record<string, unknown> {
  itemId: string | null;
  title: string | null;
}

export const hoverStore = createHoverStore<AppHoverState>({
  itemId: null,
  title: null,
});
```

Inside a Three.js mesh:

```tsx
<mesh
  onPointerOver={(e) => {
    e.stopPropagation();
    hoverStore.set({ itemId: item.id, title: item.title });
  }}
  onPointerOut={() => hoverStore.clear()}
/>
```

Inside a leaf HUD component (outside `<Canvas>`):

```tsx
export function HoverPreviewBar() {
  const { itemId, title } = hoverStore.useHoverStore();
  if (!itemId) return null;
  return (
    <div className="spatial-glass fixed bottom-16 left-1/2 z-20 -translate-x-1/2 rounded-lg px-3 py-1.5 text-xs text-slate-200">
      {title}
    </div>
  );
}
```

Because `<App>` and `<Canvas>` never call `hoverStore.useHoverStore()`, hovering across 3D meshes causes **0** canvas re-renders.

---

## 5. Collision-Free Screen-Space Labels (No `<Html>` Portals)

Project 3D anchors into screen coordinates inside a lightweight projector component in `<Canvas>`, solve collisions with `resolveLabelCollisions`, and render clickable HTML buttons in an overlay `<div>` outside `<Canvas>`:

```ts
import * as THREE from 'three';
import {
  resolveLabelCollisions,
  type LabelCandidate,
  type LabelViewportBounds,
  type PlacedLabel,
} from '@michaelzag/spatial-ui';

export function projectLabels(
  items: Array<{ id: string; label: string; pos: [number, number, number]; priority: number }>,
  camera: THREE.Camera,
  width: number,
  height: number,
  bounds: LabelViewportBounds,
): PlacedLabel<{ label: string }>[] {
  const v = new THREE.Vector3();
  const candidates: LabelCandidate<{ label: string }>[] = [];

  for (const item of items) {
    v.set(item.pos[0], item.pos[1], item.pos[2]).project(camera);
    if (v.z < -1 || v.z > 1) continue; // behind camera or beyond far plane

    const cx = (v.x * 0.5 + 0.5) * width;
    const cy = (-v.y * 0.5 + 0.5) * height;
    const w = Math.min(220, item.label.length * 7 + 20);
    const h = 24;

    candidates.push({
      id: item.id,
      priority: item.priority,
      width: w,
      height: h,
      payload: { label: item.label },
      // Ordered fallback slots: above, below, right, left
      slots: [
        [cx - w / 2, cy - h - 12],
        [cx - w / 2, cy + 12],
        [cx + 14, cy - h / 2],
        [cx - w - 14, cy - h / 2],
      ],
    });
  }

  return resolveLabelCollisions(candidates, bounds, 4);
}
```

Render the returned `PlacedLabel[]` as `position: absolute; transform: translate3d(x, y, 0)` buttons in a `pointer-events-none` container over the `<Canvas>` (with `pointer-events-auto` on each button).

---

## 6. Post-Processing & Hi-Res Screenshots

Wrap `@react-three/postprocessing`'s `<EffectComposer>` in `<PostProcessBoundary>` so a WebGL shader/MSAA failure degrades cleanly without crashing the scene, and mount `<FrameCaptureBridge />` inside `<Canvas>` so `captureSpatialScreenshot` captures the rendered post-processed frame even with `preserveDrawingBuffer: false`:

```tsx
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import {
  FrameCaptureBridge,
  PostProcessBoundary,
  captureSpatialScreenshot,
} from '@michaelzag/spatial-ui';

// Inside <Canvas gl={{ preserveDrawingBuffer: false }}>:
<PostProcessBoundary>
  <EffectComposer multisampling={0}>
    <Bloom mipmapBlur luminanceThreshold={1.0} intensity={0.65} />
  </EffectComposer>
</PostProcessBoundary>
<FrameCaptureBridge
  onCaptureReady={(fn) => {
    captureFrameRef.current = fn;
  }}
/>

// In your HUD "Shot" button (Shift+Click forces PNG download instead of clipboard copy):
<button
  type="button"
  onClick={(e) =>
    void captureSpatialScreenshot({
      appName: 'MyApp',
      subtitleParts: ['3D', 'Overview'],
      cameraController: controllerRef.current,
      captureFrame: captureFrameRef.current,
      forceDownload: e.shiftKey,
      onToast: (text, color) => showToast(text, color),
    })
  }
>
  Shot
</button>
```
