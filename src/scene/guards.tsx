import { Component as ReactComponent, type ReactNode, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

export interface WebGLErrorBoundaryProps {
  children: ReactNode;
  onFallback2D: () => void;
  title?: string;
  message?: string;
  fallbackLabel?: string;
}

export class WebGLErrorBoundary extends ReactComponent<WebGLErrorBoundaryProps, { hasError: boolean }> {
  constructor(props: WebGLErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#020617] text-slate-200">
          <div className="spatial-glass max-w-md rounded-xl p-6 text-center">
            <h2 className="text-lg font-semibold text-white">{this.props.title ?? '3D Canvas Unavailable'}</h2>
            <p className="mt-2 text-sm text-slate-400">
              {this.props.message ??
                'WebGL context could not be initialized on this browser. Switch to the 2D Table View to keep working.'}
            </p>
            <button
              type="button"
              onClick={this.props.onFallback2D}
              className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
            >
              {this.props.fallbackLabel ?? 'Open 2D List View'}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export class PostProcessBoundary extends ReactComponent<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

/**
 * Guards against Chromium WebGLRenderingContextBase::Reshape() silently shrinking
 * gl.drawingBufferWidth/Height below canvas.width/height under GPU memory pressure.
 * If a mismatch > 2px is detected, steps DPR down so gl.viewport matches 1:1.
 */
export function DrawingBufferSync() {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const setDpr = useThree((s) => s.setDpr);
  const lastAdjustedRef = useRef<string>('');

  useFrame(() => {
    const ctx = gl.getContext();
    const dbW = ctx.drawingBufferWidth;
    const dbH = ctx.drawingBufferHeight;
    const el = gl.domElement;
    if (dbW <= 0 || dbH <= 0 || size.width <= 0 || size.height <= 0) return;
    if (Math.abs(dbW - el.width) <= 2 && Math.abs(dbH - el.height) <= 2) {
      lastAdjustedRef.current = '';
      return;
    }
    const sig = `${el.width}x${el.height}->${dbW}x${dbH}`;
    if (lastAdjustedRef.current === sig) return;
    lastAdjustedRef.current = sig;
    const safeDpr = Math.max(0.5, Math.floor(Math.min(dbW / size.width, dbH / size.height) * 100) / 100);
    setDpr(safeDpr);
  });

  return null;
}

/**
 * Captures the freshly rendered WebGL frame immediately after EffectComposer (priority 1)
 * before the browser swaps buffers, so Shot works cleanly with preserveDrawingBuffer: false.
 */
export function FrameCaptureBridge({
  onCaptureReady,
}: {
  onCaptureReady?: (fn: (() => Promise<string | null>) | null) => void;
}) {
  const pendingRef = useRef<Array<(dataUrl: string | null) => void>>([]);
  const onReadyRef = useRef(onCaptureReady);
  onReadyRef.current = onCaptureReady;

  useEffect(() => {
    const capture = () =>
      new Promise<string | null>((resolve) => {
        let settled = false;
        const done = (val: string | null) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          resolve(val);
        };
        const timer = window.setTimeout(() => done(null), 1000);
        pendingRef.current.push(done);
      });
    onReadyRef.current?.(capture);
    return () => {
      onReadyRef.current?.(null);
      while (pendingRef.current.length > 0) {
        pendingRef.current.shift()?.(null);
      }
    };
  }, []);

  useFrame(({ gl }) => {
    if (pendingRef.current.length === 0) return;
    let dataUrl: string | null = null;
    try {
      dataUrl = gl.domElement.toDataURL('image/png');
    } catch {
      dataUrl = null;
    }
    while (pendingRef.current.length > 0) {
      pendingRef.current.shift()?.(dataUrl);
    }
  }, 2);

  return null;
}
