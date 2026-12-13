# Playwright E2E Testing Guide — `@michaelzag/spatial-ui`

`@michaelzag/spatial-ui/testing` exports zero-React, zero-Three helpers so Playwright tests can verify WebGL UX invariants in headless Chromium without bundling React into the test runner.

---

## 1. Headless Chromium WebGL Configuration

In `playwright.config.ts`, enable Angle + SwiftShader so Three.js WebGL renders reliably on headless CI runners without a physical GPU:

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 120_000,
  use: {
    viewport: { width: 1440, height: 900 },
    launchOptions: {
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
      ],
    },
  },
});
```

---

## 2. Core Camera & Layout Invariant Tests

`CameraRig` exposes `window.__SPATIAL_CAM__` (`CameraController`), letting tests read exact camera coordinates without fragile pixel scraping:

```ts
import { expect, test } from '@playwright/test';
import { findOverlappingRects, waitAnimationFrames } from '@michaelzag/spatial-ui/testing';

test('left-drag pans horizontally (target.y locked) and right-drag rotates without zooming', async ({ page }) => {
  await page.goto('/');
  await page.waitForSelector('canvas');
  await waitAnimationFrames(page, 6);

  const getCam = () =>
    page.evaluate(() => {
      const cam = (window as unknown as { __SPATIAL_CAM__: { getState: () => { position: number[]; target: number[] } } })
        .__SPATIAL_CAM__;
      const s = cam.getState();
      const dx = s.position[0] - s.target[0];
      const dy = s.position[1] - s.target[1];
      const dz = s.position[2] - s.target[2];
      return { ...s, radius: Math.hypot(dx, dy, dz) };
    });

  // 1. Left-drag pan: horizontal XZ moves, target.y stays locked
  const beforePan = await getCam();
  await page.mouse.move(720, 450);
  await page.mouse.down({ button: 'left' });
  await page.mouse.move(540, 380, { steps: 10 });
  await page.mouse.up({ button: 'left' });
  await waitAnimationFrames(page, 12);
  const afterPan = await getCam();

  const xzShift = Math.hypot(
    afterPan.target[0] - beforePan.target[0],
    afterPan.target[2] - beforePan.target[2],
  );
  expect(xzShift).toBeGreaterThan(2);
  expect(Math.abs(afterPan.target[1] - beforePan.target[1])).toBeLessThan(0.05);

  // 2. Right-drag rotate: position orbits around target, radius stays constant
  const beforeRot = await getCam();
  await page.mouse.move(720, 450);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(880, 410, { steps: 10 });
  await page.mouse.up({ button: 'right' });
  await waitAnimationFrames(page, 12);
  const afterRot = await getCam();

  const posShift = Math.hypot(
    afterRot.position[0] - beforeRot.position[0],
    afterRot.position[1] - beforeRot.position[1],
    afterRot.position[2] - beforeRot.position[2],
  );
  expect(posShift).toBeGreaterThan(2);
  expect(Math.abs(afterRot.radius - beforeRot.radius)).toBeLessThan(0.5);
});
```

---

## 3. Zero Overlapping Screen-Space Labels

Collect bounding boxes of your projected HTML labels and assert zero collisions with `findOverlappingRects`:

```ts
test('screen-space 3D labels never overlap', async ({ page }) => {
  await page.goto('/');
  await page.waitForSelector('canvas');
  await waitAnimationFrames(page, 8);

  const rects = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('[data-testid="spatial-label"]')).map((el) => {
      const r = el.getBoundingClientRect();
      return { id: el.dataset.id ?? el.textContent ?? '', x: r.x, y: r.y, width: r.width, height: r.height };
    }),
  );

  expect(rects.length).toBeGreaterThan(0);
  expect(findOverlappingRects(rects, 2)).toEqual([]);
});
```

---

## 4. Settings Persistence Across Reload

`CameraSettingsSection` provides stable `data-testid` attributes (`setting-zoom-speed`, `setting-invert-zoom`, etc.):

```ts
test('camera settings apply live and persist across reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /settings/i }).click();

  const zoomSlider = page.getByTestId('setting-zoom-speed');
  await zoomSlider.fill('2.2');
  await zoomSlider.dispatchEvent('change');

  const invertZoom = page.getByTestId('setting-invert-zoom');
  await invertZoom.click();
  await expect(invertZoom).toHaveAttribute('aria-checked', 'true');

  await page.reload();
  await page.getByRole('button', { name: /settings/i }).click();
  await expect(page.getByTestId('setting-zoom-speed')).toHaveValue('2.2');
  await expect(page.getByTestId('setting-invert-zoom')).toHaveAttribute('aria-checked', 'true');
});
```

---

## 5. Hover Zero-Rerender Gate

Instrument your `<Canvas>` wrapper in dev/test builds with a `window.__CANVAS_RENDERS__` counter (incremented in the memoized Canvas component body), hover across multiple interactive elements, and assert `rendersAfter === rendersBefore`:

```ts
const before = await page.evaluate(() => (window as unknown as { __CANVAS_RENDERS__: number }).__CANVAS_RENDERS__);
await page.mouse.move(600, 420, { steps: 8 });
await page.mouse.move(740, 460, { steps: 8 });
await waitAnimationFrames(page, 6);
const after = await page.evaluate(() => (window as unknown as { __CANVAS_RENDERS__: number }).__CANVAS_RENDERS__);
expect(after).toBe(before);
```

---

## 6. Headless SwiftShader CI Tips

- **Wait on conditions, not tiny frame counts after async state updates:** On software WebGL (SwiftShader), a single `requestAnimationFrame` can take 100–300ms. Use `expect.poll(...)` or `waitForFunction(...)` after triggering API/SSE updates rather than assuming 3–4 frames is always enough.
- **Gate unasserted debug screenshots in CI:** Calling `page.screenshot()` repeatedly on a large SwiftShader canvas adds several seconds per shot. Save diagnostic screenshots only locally (`if (!process.env.CI)`) or on test failure.
- **Check `drawingBuffer` alignment:** Assert `gl.drawingBufferWidth === canvas.width` (within 2px) to catch GPU memory pressure shrink regressions early.
