import { describe, expect, it } from 'vitest';
import {
  cartesianToSpherical,
  computeCursorZoomTargetPull,
  computeWheelZoomScale,
  dampExp,
  shortestAngleDelta,
  sphericalToCartesian,
  zoomStepFactor,
} from './cameraMath';

describe('cameraMath', () => {
  it('round-trips cartesian <-> spherical coordinates cleanly', () => {
    const target: [number, number, number] = [12, -1.5, -8];
    const pos: [number, number, number] = [28, 34, 42];
    const sph = cartesianToSpherical(pos, target);
    const back = sphericalToCartesian(target, sph.radius, sph.theta, sph.phi);
    expect(back[0]).toBeCloseTo(pos[0], 4);
    expect(back[1]).toBeCloseTo(pos[1], 4);
    expect(back[2]).toBeCloseTo(pos[2], 4);
  });

  it('computes shortest angular delta across the +/-PI wrap boundary', () => {
    const d1 = shortestAngleDelta(Math.PI - 0.1, -Math.PI + 0.1);
    expect(d1).toBeCloseTo(0.2, 5);
    const d2 = shortestAngleDelta(-Math.PI + 0.1, Math.PI - 0.1);
    expect(d2).toBeCloseTo(-0.2, 5);
  });

  it('dampExp is frame-rate independent (two 1/120s steps match one 1/60s step)', () => {
    const oneStep = dampExp(0, 100, 0.14, 1 / 60);
    const half1 = dampExp(0, 100, 0.14, 1 / 120);
    const twoSteps = dampExp(half1, 100, 0.14, 1 / 120);
    expect(twoSteps).toBeCloseTo(oneStep, 6);
    expect(oneStep).toBeCloseTo(14, 4);
  });

  it('computeWheelZoomScale respects zoomSpeed and invertZoom', () => {
    const zoomIn = computeWheelZoomScale(-120, 1.0, false);
    const zoomOut = computeWheelZoomScale(120, 1.0, false);
    const invertedIn = computeWheelZoomScale(-120, 1.0, true);
    expect(zoomIn).toBeLessThan(1);
    expect(zoomOut).toBeGreaterThan(1);
    expect(invertedIn).toBeCloseTo(zoomOut, 6);
    expect(computeWheelZoomScale(-120, 2.0, false)).toBeLessThan(zoomIn);
  });

  it('computeCursorZoomTargetPull keeps target.y locked and ignores zoom-out', () => {
    const target: [number, number, number] = [0, -0.5, 0];
    const hit: [number, number, number] = [40, -0.5, -20];
    expect(computeCursorZoomTargetPull(target, hit, 1.05, 50)).toEqual(target);
    const pulled = computeCursorZoomTargetPull(target, hit, 0.9, 50);
    expect(pulled[0]).toBeGreaterThan(0);
    expect(pulled[1]).toBe(-0.5);
    expect(pulled[2]).toBeLessThan(0);
  });

  it('zoomStepFactor scales symmetrically for in and out', () => {
    expect(zoomStepFactor(1.0, 'in')).toBeCloseTo(0.84, 5);
    expect(zoomStepFactor(1.0, 'out')).toBeCloseTo(1.19, 5);
    expect(zoomStepFactor(2.0, 'in')).toBeLessThan(zoomStepFactor(1.0, 'in'));
  });
});
