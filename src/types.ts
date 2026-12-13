export type Vec3 = [number, number, number];
export type SpatialMode = '2d' | '3d';

export interface CameraControlSettings {
  zoomSpeed: number;
  panSpeed: number;
  rotateSpeed: number;
  dampingFactor: number;
  flySpeed: number;
  invertZoom: boolean;
  invertOrbit: boolean;
}

export interface CameraLimits {
  fov: number;
  minPolar: number;
  maxPolar2D: number;
  maxPolar3D: number;
  minDist: number;
  maxDist: number;
}

export interface CameraTarget {
  lookAt: Vec3;
  position: Vec3;
  nonce: number;
}

export interface CameraController {
  pan: (rightDelta: number, forwardDelta: number) => void;
  rotate: (azimuthDelta: number, polarDelta: number) => void;
  zoom: (scaleFactor: number) => void;
  setPose: (position: Vec3, target: Vec3) => void;
  getState: () => { position: Vec3; target: Vec3 };
}

export interface SpatialTheme {
  id: string;
  bgHex: string;
  fogHex: string;
  gridPrimaryHex: string;
  gridAccentHex: string;
  accentHex: string;
  glassBg: string;
  glassStrongBg: string;
  glassBorder: string;
}
