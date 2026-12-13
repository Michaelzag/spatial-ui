import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { CameraControlSettings, CameraController, CameraLimits, CameraTarget, SpatialMode, Vec3 } from '../types.js';
import { DEFAULT_CAMERA_SETTINGS } from '../settings/cameraSettings.js';
import {
  cartesianToSpherical,
  computeCursorZoomTargetPull,
  computeWheelZoomScale,
  dampExp,
  shortestAngleDelta,
  sphericalToCartesian,
} from './cameraMath.js';

export const DEFAULT_CAMERA_LIMITS: CameraLimits = {
  fov: 44,
  minPolar: 0.14,
  maxPolar2D: Math.PI / 2 - 0.08,
  maxPolar3D: Math.PI - 0.18,
  minDist: 5,
  maxDist: 360,
};

export interface CameraRigProps {
  cameraTarget: CameraTarget | null;
  reduceMotion: boolean;
  controlsEnabled?: boolean;
  spatialMode?: SpatialMode;
  cameraSettings?: CameraControlSettings;
  limits?: Partial<CameraLimits>;
  initialPosition?: Vec3;
  initialTarget?: Vec3;
  /** Optional window global name for E2E/debug handle (default: '__SPATIAL_CAM__'). */
  globalHandleName?: string;
  onControllerReady?: (ctrl: CameraController | null) => void;
}

type DragMode = 'none' | 'pan' | 'rotate' | 'dolly';

interface RigState {
  target: Vec3;
  goalTarget: Vec3;
  radius: number;
  goalRadius: number;
  theta: number;
  goalTheta: number;
  phi: number;
  goalPhi: number;
  flyActive: boolean;
  dragMode: DragMode;
  activePointerId: number | null;
  lastX: number;
  lastY: number;
  touches: Map<number, { x: number; y: number }>;
  lastPinchDist: number | null;
}

export function CameraRig({
  cameraTarget,
  reduceMotion,
  controlsEnabled = true,
  spatialMode = '3d',
  cameraSettings = DEFAULT_CAMERA_SETTINGS,
  limits,
  initialPosition = [0, 30, 50],
  initialTarget = [0, -0.5, 0],
  globalHandleName = '__SPATIAL_CAM__',
  onControllerReady,
}: CameraRigProps) {
  const { camera, gl } = useThree();

  const mergedLimits: CameraLimits = {
    ...DEFAULT_CAMERA_LIMITS,
    ...limits,
  };
  const maxPolar = spatialMode === '3d' ? mergedLimits.maxPolar3D : mergedLimits.maxPolar2D;

  const limitsRef = useRef<CameraLimits>(mergedLimits);
  limitsRef.current = mergedLimits;
  const settingsRef = useRef<CameraControlSettings>(cameraSettings);
  settingsRef.current = cameraSettings;
  const maxPolarRef = useRef(maxPolar);
  maxPolarRef.current = maxPolar;
  const enabledRef = useRef(controlsEnabled);
  enabledRef.current = controlsEnabled;
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;
  const lastAppliedNonceRef = useRef<number>(-1);

  const initialSph = cartesianToSpherical(initialPosition, initialTarget);
  const rigRef = useRef<RigState>({
    target: [initialTarget[0], initialTarget[1], initialTarget[2]],
    goalTarget: [initialTarget[0], initialTarget[1], initialTarget[2]],
    radius: initialSph.radius,
    goalRadius: initialSph.radius,
    theta: initialSph.theta,
    goalTheta: initialSph.theta,
    phi: initialSph.phi,
    goalPhi: initialSph.phi,
    flyActive: false,
    dragMode: 'none',
    activePointerId: null,
    lastX: 0,
    lastY: 0,
    touches: new Map(),
    lastPinchDist: null,
  });

  const scratchRef = useRef({
    raycaster: new THREE.Raycaster(),
    ndc: new THREE.Vector2(),
    plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    hit: new THREE.Vector3(),
  });

  // Clamp phi smoothly if switching from 3D to 2D while underneath the floor plane
  useEffect(() => {
    const r = rigRef.current;
    const minP = limitsRef.current.minPolar;
    r.goalPhi = Math.max(minP, Math.min(maxPolar, r.goalPhi));
    r.phi = Math.max(minP, Math.min(maxPolar, r.phi));
  }, [maxPolar]);

  // Programmatic CameraController API (keyboard, NavPad, bookmarks, E2E metrics)
  useEffect(() => {
    const applyImmediateCamera = (r: RigState) => {
      const pos = sphericalToCartesian(r.target, r.radius, r.theta, r.phi);
      camera.position.set(pos[0], pos[1], pos[2]);
      camera.lookAt(r.target[0], r.target[1], r.target[2]);
      camera.updateMatrixWorld();
    };

    const controller: CameraController = {
      pan(rightDelta: number, forwardDelta: number) {
        const r = rigRef.current;
        r.flyActive = false;
        const sinT = Math.sin(r.theta);
        const cosT = Math.cos(r.theta);
        const dx = cosT * rightDelta - sinT * forwardDelta;
        const dz = -sinT * rightDelta - cosT * forwardDelta;
        r.goalTarget = [r.goalTarget[0] + dx, r.goalTarget[1], r.goalTarget[2] + dz];
        if (reduceMotionRef.current) {
          r.target = [...r.goalTarget];
          applyImmediateCamera(r);
        }
      },
      rotate(azimuthDelta: number, polarDelta: number) {
        const r = rigRef.current;
        const minP = limitsRef.current.minPolar;
        r.flyActive = false;
        r.goalTheta += azimuthDelta;
        r.goalPhi = Math.max(minP, Math.min(maxPolarRef.current, r.goalPhi + polarDelta));
        if (reduceMotionRef.current) {
          r.theta = r.goalTheta;
          r.phi = r.goalPhi;
          applyImmediateCamera(r);
        }
      },
      zoom(scaleFactor: number) {
        const r = rigRef.current;
        const { minDist, maxDist } = limitsRef.current;
        r.flyActive = false;
        r.goalRadius = Math.max(minDist, Math.min(maxDist, r.goalRadius * scaleFactor));
        if (reduceMotionRef.current) {
          r.radius = r.goalRadius;
          applyImmediateCamera(r);
        }
      },
      setPose(position: Vec3, target: Vec3) {
        const r = rigRef.current;
        const { minDist, maxDist, minPolar } = limitsRef.current;
        const sph = cartesianToSpherical(position, target);
        const clampedR = Math.max(minDist, Math.min(maxDist, sph.radius));
        const clampedPhi = Math.max(minPolar, Math.min(maxPolarRef.current, sph.phi));
        r.flyActive = false;
        r.target = [target[0], target[1], target[2]];
        r.goalTarget = [target[0], target[1], target[2]];
        r.radius = clampedR;
        r.goalRadius = clampedR;
        r.theta = sph.theta;
        r.goalTheta = sph.theta;
        r.phi = clampedPhi;
        r.goalPhi = clampedPhi;
        applyImmediateCamera(r);
      },
      getState() {
        const r = rigRef.current;
        const pos = sphericalToCartesian(r.target, r.radius, r.theta, r.phi);
        return {
          position: pos,
          target: [r.target[0], r.target[1], r.target[2]],
        };
      },
    };

    const win = window as unknown as Record<string, unknown>;
    if (globalHandleName) win[globalHandleName] = controller;
    win.__SPATIAL_CAM__ = controller;
    onControllerReady?.(controller);
    return () => {
      if (globalHandleName && win[globalHandleName] === controller) delete win[globalHandleName];
      if (win.__SPATIAL_CAM__ === controller) delete win.__SPATIAL_CAM__;
      onControllerReady?.(null);
    };
  }, [camera, globalHandleName, onControllerReady]);

  // Apply explicit fly-to targets at most once per nonce
  useEffect(() => {
    if (!cameraTarget) return;
    if (lastAppliedNonceRef.current === cameraTarget.nonce) return;
    lastAppliedNonceRef.current = cameraTarget.nonce;

    const r = rigRef.current;
    const { minDist, maxDist, minPolar } = limitsRef.current;
    const sph = cartesianToSpherical(cameraTarget.position, cameraTarget.lookAt);
    const clampedR = Math.max(minDist, Math.min(maxDist, sph.radius));
    const clampedPhi = Math.max(minPolar, Math.min(maxPolarRef.current, sph.phi));

    r.goalTarget = [cameraTarget.lookAt[0], cameraTarget.lookAt[1], cameraTarget.lookAt[2]];
    r.goalRadius = clampedR;
    r.goalTheta = r.theta + shortestAngleDelta(r.theta, sph.theta);
    r.goalPhi = clampedPhi;

    if (reduceMotion) {
      r.target = [...r.goalTarget];
      r.radius = r.goalRadius;
      r.theta = r.goalTheta;
      r.phi = r.goalPhi;
      r.flyActive = false;
      const pos = sphericalToCartesian(r.target, r.radius, r.theta, r.phi);
      camera.position.set(pos[0], pos[1], pos[2]);
      camera.lookAt(r.target[0], r.target[1], r.target[2]);
      camera.updateMatrixWorld();
    } else {
      r.flyActive = true;
    }
  }, [cameraTarget, camera, reduceMotion]);

  // Native pointer + wheel + touch RTS/map input handlers on the WebGL canvas
  useEffect(() => {
    const dom = gl.domElement;
    if (!dom) return;
    dom.style.touchAction = 'none';

    const cancelFlyAndSyncGoals = (r: RigState) => {
      if (!r.flyActive) return;
      r.flyActive = false;
      r.goalTarget = [...r.target];
      r.goalRadius = r.radius;
      r.goalTheta = r.theta;
      r.goalPhi = r.phi;
    };

    const panByPixels = (dxPx: number, dyPx: number) => {
      const r = rigRef.current;
      const rect = dom.getBoundingClientRect();
      const vh = Math.max(rect.height, 300);
      const persp = camera as THREE.PerspectiveCamera;
      const fovRad = ((typeof persp.fov === 'number' ? persp.fov : limitsRef.current.fov) * Math.PI) / 180;
      const worldPerPx = (2 * r.goalRadius * Math.tan(fovRad / 2)) / vh;
      const speed = settingsRef.current.panSpeed;
      const rightWorld = -dxPx * worldPerPx * speed;
      const forwardWorld = dyPx * worldPerPx * speed;

      const sinT = Math.sin(r.theta);
      const cosT = Math.cos(r.theta);
      const wx = cosT * rightWorld - sinT * forwardWorld;
      const wz = -sinT * rightWorld - cosT * forwardWorld;
      r.goalTarget = [r.goalTarget[0] + wx, r.goalTarget[1], r.goalTarget[2] + wz];
    };

    const rotateByPixels = (dxPx: number, dyPx: number) => {
      const r = rigRef.current;
      const rect = dom.getBoundingClientRect();
      const vh = Math.max(rect.height, 300);
      const s = settingsRef.current;
      const sign = s.invertOrbit ? -1 : 1;
      const factor = ((2 * Math.PI) / vh) * s.rotateSpeed * sign;
      r.goalTheta -= dxPx * factor;
      r.goalPhi = Math.max(limitsRef.current.minPolar, Math.min(maxPolarRef.current, r.goalPhi - dyPx * factor));
    };

    const resetDrag = () => {
      const r = rigRef.current;
      r.dragMode = 'none';
      r.activePointerId = null;
      r.touches.clear();
      r.lastPinchDist = null;
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!enabledRef.current) return;
      const r = rigRef.current;

      if (e.pointerType === 'touch') {
        cancelFlyAndSyncGoals(r);
        r.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (r.touches.size === 1) {
          r.dragMode = 'pan';
          r.activePointerId = e.pointerId;
          r.lastX = e.clientX;
          r.lastY = e.clientY;
        } else if (r.touches.size === 2) {
          const pts = Array.from(r.touches.values());
          r.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          r.dragMode = 'none';
        }
        return;
      }

      if (e.button === 0) {
        cancelFlyAndSyncGoals(r);
        r.dragMode = e.shiftKey || e.ctrlKey || e.metaKey ? 'rotate' : 'pan';
      } else if (e.button === 2) {
        cancelFlyAndSyncGoals(r);
        r.dragMode = e.shiftKey || e.ctrlKey || e.metaKey ? 'pan' : 'rotate';
      } else if (e.button === 1) {
        cancelFlyAndSyncGoals(r);
        r.dragMode = 'dolly';
      } else {
        return;
      }
      r.activePointerId = e.pointerId;
      r.lastX = e.clientX;
      r.lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!enabledRef.current) return;
      const r = rigRef.current;
      const { minDist, maxDist } = limitsRef.current;

      if (e.pointerType === 'touch') {
        if (!r.touches.has(e.pointerId)) return;
        r.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (r.touches.size === 2) {
          const pts = Array.from(r.touches.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          if (r.lastPinchDist && r.lastPinchDist > 4 && dist > 4) {
            const scale = Math.pow(r.lastPinchDist / dist, settingsRef.current.zoomSpeed);
            r.goalRadius = Math.max(minDist, Math.min(maxDist, r.goalRadius * scale));
          }
          r.lastPinchDist = dist;
          return;
        }
        if (r.dragMode === 'pan' && r.activePointerId === e.pointerId) {
          panByPixels(e.clientX - r.lastX, e.clientY - r.lastY);
          r.lastX = e.clientX;
          r.lastY = e.clientY;
        }
        return;
      }

      if (r.dragMode === 'none') return;
      if (e.buttons === 0) {
        resetDrag();
        return;
      }
      const dx = e.clientX - r.lastX;
      const dy = e.clientY - r.lastY;
      r.lastX = e.clientX;
      r.lastY = e.clientY;

      if (r.dragMode === 'pan') {
        panByPixels(dx, dy);
      } else if (r.dragMode === 'rotate') {
        rotateByPixels(dx, dy);
      } else if (r.dragMode === 'dolly') {
        if (dy !== 0) {
          const scale = computeWheelZoomScale(dy, settingsRef.current.zoomSpeed * 0.45, settingsRef.current.invertZoom);
          r.goalRadius = Math.max(minDist, Math.min(maxDist, r.goalRadius * scale));
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const r = rigRef.current;
      if (e.pointerType === 'touch') {
        r.touches.delete(e.pointerId);
        if (r.touches.size < 2) r.lastPinchDist = null;
        if (r.touches.size === 0) resetDrag();
        return;
      }
      if (r.activePointerId === null || r.activePointerId === e.pointerId || e.buttons === 0) {
        resetDrag();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!enabledRef.current) return;
      const r = rigRef.current;
      if (r.dragMode === 'rotate' || (e.buttons & 2) !== 0) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      cancelFlyAndSyncGoals(r);

      const { minDist, maxDist } = limitsRef.current;
      const s = settingsRef.current;
      const scale = computeWheelZoomScale(e.deltaY, s.zoomSpeed, s.invertZoom);
      const nextRadius = Math.max(minDist, Math.min(maxDist, r.goalRadius * scale));
      const actualScale = nextRadius / Math.max(r.goalRadius, 1e-4);
      r.goalRadius = nextRadius;

      if (actualScale < 0.999) {
        const rect = dom.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const sc = scratchRef.current;
          sc.ndc.set(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            -((e.clientY - rect.top) / rect.height) * 2 + 1,
          );
          sc.plane.constant = -r.goalTarget[1];
          sc.raycaster.setFromCamera(sc.ndc, camera);
          if (sc.raycaster.ray.intersectPlane(sc.plane, sc.hit)) {
            r.goalTarget = computeCursorZoomTargetPull(
              r.goalTarget,
              [sc.hit.x, sc.hit.y, sc.hit.z],
              actualScale,
              r.goalRadius,
            );
          }
        }
      }
    };

    dom.addEventListener('contextmenu', onContextMenu);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', resetDrag);
    window.addEventListener('blur', resetDrag);

    return () => {
      dom.removeEventListener('contextmenu', onContextMenu);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', resetDrag);
      window.removeEventListener('blur', resetDrag);
    };
  }, [gl, camera]);

  useFrame((_, delta) => {
    const r = rigRef.current;
    const s = settingsRef.current;

    if (reduceMotionRef.current) {
      r.target = [...r.goalTarget];
      r.radius = r.goalRadius;
      r.theta = r.goalTheta;
      r.phi = r.goalPhi;
      r.flyActive = false;
    } else if (r.flyActive) {
      const flyDamp = Math.max(0.06, Math.min(0.45, s.flySpeed / 40));
      r.target[0] = dampExp(r.target[0], r.goalTarget[0], flyDamp, delta);
      r.target[1] = dampExp(r.target[1], r.goalTarget[1], flyDamp, delta);
      r.target[2] = dampExp(r.target[2], r.goalTarget[2], flyDamp, delta);
      r.radius = dampExp(r.radius, r.goalRadius, flyDamp, delta);
      r.theta = dampExp(r.theta, r.goalTheta, flyDamp, delta);
      r.phi = dampExp(r.phi, r.goalPhi, flyDamp, delta);

      const err =
        Math.hypot(r.target[0] - r.goalTarget[0], r.target[1] - r.goalTarget[1], r.target[2] - r.goalTarget[2]) +
        Math.abs(r.radius - r.goalRadius) +
        Math.abs(r.theta - r.goalTheta) * 10 +
        Math.abs(r.phi - r.goalPhi) * 10;
      if (err < 0.08) {
        r.flyActive = false;
      }
    } else {
      const d = s.dampingFactor;
      r.target[0] = dampExp(r.target[0], r.goalTarget[0], d, delta);
      r.target[1] = dampExp(r.target[1], r.goalTarget[1], d, delta);
      r.target[2] = dampExp(r.target[2], r.goalTarget[2], d, delta);
      r.radius = dampExp(r.radius, r.goalRadius, d, delta);
      r.theta = dampExp(r.theta, r.goalTheta, d, delta);
      r.phi = dampExp(r.phi, r.goalPhi, d, delta);
    }

    const pos = sphericalToCartesian(r.target, r.radius, r.theta, r.phi);
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(r.target[0], r.target[1], r.target[2]);
  });

  return null;
}
