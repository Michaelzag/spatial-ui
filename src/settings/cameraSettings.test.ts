import { describe, expect, it } from 'vitest';
import {
  CAMERA_SETTINGS_LIMITS,
  clampCameraSettings,
  DEFAULT_CAMERA_SETTINGS,
} from './cameraSettings';

describe('cameraSettings', () => {
  it('returns defaults when partial is null or empty', () => {
    expect(clampCameraSettings(null)).toEqual(DEFAULT_CAMERA_SETTINGS);
    expect(clampCameraSettings({})).toEqual(DEFAULT_CAMERA_SETTINGS);
  });

  it('clamps out-of-range numeric values cleanly', () => {
    const clamped = clampCameraSettings({
      zoomSpeed: 99,
      panSpeed: -5,
      rotateSpeed: Number.NaN,
      dampingFactor: 0.99,
      flySpeed: 0,
    });
    expect(clamped.zoomSpeed).toBe(CAMERA_SETTINGS_LIMITS.zoomSpeed.max);
    expect(clamped.panSpeed).toBe(CAMERA_SETTINGS_LIMITS.panSpeed.min);
    expect(clamped.rotateSpeed).toBe(DEFAULT_CAMERA_SETTINGS.rotateSpeed);
    expect(clamped.dampingFactor).toBe(CAMERA_SETTINGS_LIMITS.dampingFactor.max);
    expect(clamped.flySpeed).toBe(CAMERA_SETTINGS_LIMITS.flySpeed.min);
  });

  it('parses booleans strictly and falls back on non-booleans', () => {
    const res = clampCameraSettings({
      invertZoom: true,
      invertOrbit: 'yes' as unknown as boolean,
    });
    expect(res.invertZoom).toBe(true);
    expect(res.invertOrbit).toBe(false);
  });
});
