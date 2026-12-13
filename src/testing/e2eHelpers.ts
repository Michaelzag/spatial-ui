// Self-contained Playwright E2E invariant helpers (zero React/Three runtime dependencies)

export interface RectMetric {
  id?: string;
  text?: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Finds all pairs of screen-space rectangles overlapping by more than `minOverlapPx` in both axes.
 */
export function findOverlappingRects(rects: RectMetric[], minOverlapPx = 2): Array<[string, string]> {
  const overlaps: Array<[string, string]> = [];
  for (let i = 0; i < rects.length; i++) {
    const a = rects[i];
    for (let j = i + 1; j < rects.length; j++) {
      const b = rects[j];
      const ix = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
      const iy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
      if (ix > minOverlapPx && iy > minOverlapPx) {
        overlaps.push([a.id || a.text || String(i), b.id || b.text || String(j)]);
      }
    }
  }
  return overlaps;
}

/**
 * Waits for `count` browser requestAnimationFrame ticks on a Playwright Page.
 */
export async function waitAnimationFrames(
  page: { evaluate: <R, A>(fn: (arg: A) => R | Promise<R>, arg: A) => Promise<R> },
  count = 3,
): Promise<void> {
  await page.evaluate(
    (n) =>
      new Promise<void>((resolve) => {
        let i = 0;
        const step = () => {
          i += 1;
          if (i >= n) resolve();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    count,
  );
}
