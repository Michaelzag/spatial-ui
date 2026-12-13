import type { Vec3 } from '../types.js';
import { CAMERA_SETTINGS_LIMITS, DEFAULT_CAMERA_SETTINGS } from '../settings/cameraSettings.js';

export interface SphericalPose {
  radius: number;
  theta: number;
  phi: number;
}

export function cartesianToSpherical(position: Vec3, target: Vec3): SphericalPose {
  const dx = position[0] - target[0];
  const dy = position[1] - target[1];
  const dz = position[2] - target[2];
  const radius = Math.max(1e-4, Math.hypot(dx, dy, dz));
  const theta = Math.atan2(dx, dz);
  const cosPhi = Math.max(-1, Math.min(1, dy / radius));
  const phi = Math.acos(cosPhi);
  return { radius, theta, phi };
}

export function sphericalToCartesian(target: Vec3, radius: number, theta: number, phi: number): Vec3 {
  const sinPhi = Math.sin(phi);
  return [
    target[0] + radius * sinPhi * Math.sin(theta),
    target[1] + radius * Math.cos(phi),
    target[2] + radius * sinPhi * Math.cos(theta),
  ];
}

/**
 * Shortest-arc angular delta in [-PI, PI] so fly-to never spins the long way around.
 */
export function shortestAngleDelta(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Frame-rate-independent exponential damping.
 * Higher dampingFactor (0.04..0.30) = snappier stop; lower = silkier glide.
 */
export function dampExp(current: number, goal: number, dampingFactor: number, deltaSec: number): number {
  const dt = Math.max(0, Math.min(0.1, deltaSec));
  const clampedDamp = Math.max(0.02, Math.min(0.6, dampingFactor));
  const rate = -60 * Math.log(1 - clampedDamp);
  const alpha = 1 - Math.exp(-rate * dt);
  return current + (goal - current) * alpha;
}

/**
 * Computes multiplicative radius zoom factor for a single wheel event.
 */
export function computeWheelZoomScale(deltaY: number, zoomSpeed: number, invertZoom: boolean): number {
  if (deltaY === 0) return 1;
  const speed = Math.max(0.1, Math.min(4.0, zoomSpeed));
  const base = Math.pow(0.95, speed);
  const zoomingIn = invertZoom ? deltaY > 0 : deltaY < 0;
  return zoomingIn ? base : 1 / base;
}

/**
 * Gently pulls the horizontal XZ orbit pivot toward the cursor's floor-plane intersection
 * when zooming in off-center (Google Maps / RTS feel).
 */
export function computeCursorZoomTargetPull(
  target: Vec3,
  hitPoint: Vec3,
  zoomScale: number,
  radius: number,
): Vec3 {
  if (zoomScale >= 1) return target;
  const dx = hitPoint[0] - target[0];
  const dz = hitPoint[2] - target[2];
  const dist = Math.hypot(dx, dz);
  if (!Number.isFinite(dist) || dist < 1e-4) return target;

  const maxOffset = Math.max(8, radius * 1.4);
  const clampedScale = dist > maxOffset ? maxOffset / dist : 1;
  const pull = Math.min(0.45, (1 - zoomScale) * 0.55);

  return [
    target[0] + dx * clampedScale * pull,
    target[1],
    target[2] + dz * clampedScale * pull,
  ];
}

/**
 * Scales button/keyboard zoom steps proportionally to zoomSpeed.
 * At default zoomSpeed=1.0: zoom-in = 0.84, zoom-out = 1.19.
 */
export function zoomStepFactor(zoomSpeed: number, direction: 'in' | 'out'): number {
  const clamped = Number.isFinite(zoomSpeed)
    ? Math.max(CAMERA_SETTINGS_LIMITS.zoomSpeed.min, Math.min(CAMERA_SETTINGS_LIMITS.zoomSpeed.max, zoomSpeed))
    : DEFAULT_CAMERA_SETTINGS.zoomSpeed;
  return direction === 'in' ? Math.pow(0.84, clamped) : Math.pow(1.19, clamped);
}
