export interface LabelCandidate<T = unknown> {
  id: string;
  priority: number;
  width: number;
  height: number;
  /** Ordered candidate anchor positions [left, top] (e.g. above, below, right, left). */
  slots: Array<[number, number]>;
  payload?: T;
}

export interface LabelViewportBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface PlacedLabel<T = unknown> {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  payload?: T;
}

/**
 * Pure priority-ordered 2D AABB multi-slot collision solver for screen-space labels.
 * Guarantees 0% overlapping labels within the unobstructed viewport bounds.
 */
export function resolveLabelCollisions<T = unknown>(
  candidates: LabelCandidate<T>[],
  bounds: LabelViewportBounds,
  padPx = 4,
): PlacedLabel<T>[] {
  const sorted = [...candidates].sort((a, b) => b.priority - a.priority);
  const placed: PlacedLabel<T>[] = [];

  for (const c of sorted) {
    for (const [sx, sy] of c.slots) {
      const x1 = sx;
      const y1 = sy;
      const x2 = sx + c.width;
      const y2 = sy + c.height;

      if (x1 < bounds.minX || x2 > bounds.maxX || y1 < bounds.minY || y2 > bounds.maxY) {
        continue;
      }

      let collides = false;
      for (const p of placed) {
        if (
          x1 < p.x + p.width + padPx &&
          x2 + padPx > p.x &&
          y1 < p.y + p.height + padPx &&
          y2 + padPx > p.y
        ) {
          collides = true;
          break;
        }
      }
      if (!collides) {
        placed.push({ id: c.id, x: x1, y: y1, width: c.width, height: c.height, payload: c.payload });
        break;
      }
    }
  }

  return placed;
}
