import { describe, expect, it } from 'vitest';
import { resolveLabelCollisions } from './collision';

describe('resolveLabelCollisions', () => {
  const bounds = { minX: 0, maxX: 800, minY: 0, maxY: 600 };

  it('places higher-priority labels first and falls back to alternate slots on collision', () => {
    const placed = resolveLabelCollisions(
      [
        { id: 'low', priority: 10, width: 100, height: 24, slots: [[100, 100], [100, 140]] },
        { id: 'high', priority: 50, width: 100, height: 24, slots: [[100, 100], [100, 140]] },
      ],
      bounds,
      4,
    );
    expect(placed.find((p) => p.id === 'high')).toMatchObject({ x: 100, y: 100 });
    expect(placed.find((p) => p.id === 'low')).toMatchObject({ x: 100, y: 140 });
  });

  it('drops labels when all candidate slots collide or fall outside viewport bounds', () => {
    const placed = resolveLabelCollisions(
      [
        { id: 'winner', priority: 100, width: 100, height: 24, slots: [[50, 50]] },
        { id: 'loser', priority: 10, width: 100, height: 24, slots: [[50, 50]] },
        { id: 'oob', priority: 90, width: 100, height: 24, slots: [[-20, 50], [750, 50]] },
      ],
      bounds,
      4,
    );
    expect(placed.map((p) => p.id)).toEqual(['winner']);
  });
});
