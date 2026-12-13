import type { CameraControlSettings } from '../types';

export const CAMERA_SETTINGS_LIMITS = {
  zoomSpeed: { min: 0.2, max: 3.0, step: 0.05 },
  panSpeed: { min: 0.3, max: 3.5, step: 0.1 },
  rotateSpeed: { min: 0.3, max: 3.0, step: 0.1 },
  dampingFactor: { min: 0.04, max: 0.3, step: 0.01 },
  flySpeed: { min: 2.0, max: 12.0, step: 0.5 },
} as const;

export const DEFAULT_CAMERA_SETTINGS: CameraControlSettings = {
  zoomSpeed: 1.0,
  panSpeed: 1.4,
  rotateSpeed: 1.1,
  dampingFactor: 0.14,
  flySpeed: 6.5,
  invertZoom: false,
  invertOrbit: false,
};

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function parseBool(val: unknown, fallback: boolean): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

export function clampCameraSettings(
  partial: Partial<Record<keyof CameraControlSettings, unknown>> | null | undefined,
  base: CameraControlSettings = DEFAULT_CAMERA_SETTINGS,
): CameraControlSettings {
  if (!partial || typeof partial !== 'object') return { ...base };
  return {
    zoomSpeed: clampNum(partial.zoomSpeed, base.zoomSpeed, CAMERA_SETTINGS_LIMITS.zoomSpeed.min, CAMERA_SETTINGS_LIMITS.zoomSpeed.max),
    panSpeed: clampNum(partial.panSpeed, base.panSpeed, CAMERA_SETTINGS_LIMITS.panSpeed.min, CAMERA_SETTINGS_LIMITS.panSpeed.max),
    rotateSpeed: clampNum(partial.rotateSpeed, base.rotateSpeed, CAMERA_SETTINGS_LIMITS.rotateSpeed.min, CAMERA_SETTINGS_LIMITS.rotateSpeed.max),
    dampingFactor: clampNum(
      partial.dampingFactor,
      base.dampingFactor,
      CAMERA_SETTINGS_LIMITS.dampingFactor.min,
      CAMERA_SETTINGS_LIMITS.dampingFactor.max,
    ),
    flySpeed: clampNum(partial.flySpeed, base.flySpeed, CAMERA_SETTINGS_LIMITS.flySpeed.min, CAMERA_SETTINGS_LIMITS.flySpeed.max),
    invertZoom: parseBool(partial.invertZoom, base.invertZoom),
    invertOrbit: parseBool(partial.invertOrbit, base.invertOrbit),
  };
}

export function loadCameraSettings(storageKey: string): CameraControlSettings {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { ...DEFAULT_CAMERA_SETTINGS };
    return clampCameraSettings(JSON.parse(raw), DEFAULT_CAMERA_SETTINGS);
  } catch {
    return { ...DEFAULT_CAMERA_SETTINGS };
  }
}

export function saveCameraSettings(storageKey: string, settings: CameraControlSettings): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(settings));
  } catch {
    // ignore quota / private-mode errors
  }
}
