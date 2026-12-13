export type {
  Vec3,
  SpatialMode,
  CameraControlSettings,
  CameraLimits,
  CameraTarget,
  CameraController,
  SpatialTheme,
} from './types.js';

export {
  cartesianToSpherical,
  sphericalToCartesian,
  shortestAngleDelta,
  dampExp,
  computeWheelZoomScale,
  computeCursorZoomTargetPull,
  zoomStepFactor,
  type SphericalPose,
} from './camera/cameraMath.js';

export { CameraRig, DEFAULT_CAMERA_LIMITS, type CameraRigProps } from './camera/CameraRig.js';

export {
  CAMERA_SETTINGS_LIMITS,
  DEFAULT_CAMERA_SETTINGS,
  clampCameraSettings,
  loadCameraSettings,
  saveCameraSettings,
} from './settings/cameraSettings.js';

export { createHoverStore, type HoverStore } from './state/createHoverStore.js';

export {
  WebGLErrorBoundary,
  PostProcessBoundary,
  DrawingBufferSync,
  FrameCaptureBridge,
  type WebGLErrorBoundaryProps,
} from './scene/guards.js';

export {
  resolveLabelCollisions,
  type LabelCandidate,
  type LabelViewportBounds,
  type PlacedLabel,
} from './scene/collision.js';

export { captureSpatialScreenshot, type SpatialScreenshotOptions } from './lib/screenshot.js';

export { NavPadPopover, type NavPadPopoverProps } from './hud/NavPadPopover.js';
export {
  CameraSettingsSection,
  SliderRow,
  ToggleRow,
  type CameraSettingsSectionProps,
  type SliderRowProps,
  type ToggleRowProps,
} from './hud/CameraSettingsSection.js';

export {
  COSMIC_THEME,
  STUDIO_THEME,
  applySpatialThemeVars,
} from './theme/spatialTheme.js';
