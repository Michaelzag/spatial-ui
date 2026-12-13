import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crosshair,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import type { CameraController } from '../types';

export interface NavPadPopoverProps {
  controller: CameraController | null;
  hasInspector?: boolean;
  rightOffsetClass?: string;
  glassClass?: string;
  onReset: () => void;
  onClose: () => void;
}

export function NavPadPopover({
  controller,
  hasInspector = false,
  rightOffsetClass = 'right-[416px]',
  glassClass = 'spatial-glass-strong',
  onReset,
  onClose,
}: NavPadPopoverProps) {
  return (
    <div
      role="region"
      aria-label="Accessible 3D Camera Controls"
      data-testid="camera-nav-pad"
      className={`${glassClass} fixed bottom-16 z-20 rounded-xl p-2.5 text-[10px] text-slate-300 shadow-2xl ${
        hasInspector ? rightOffsetClass : 'right-4'
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-4 text-[10px] uppercase tracking-wider text-slate-400">
        <span>Camera Nav (WASD / Q-E)</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close camera pad"
          className="text-slate-400 hover:text-white"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
      <div className="grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => controller?.rotate(0.25, 0)}
          aria-label="Rotate left"
          data-testid="cam-rotate-left"
          className="flex items-center justify-center rounded bg-slate-900/80 p-1.5 hover:bg-white/10"
          title="Rotate left (Q)"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => controller?.pan(0, 4)}
          aria-label="Pan north"
          data-testid="cam-pan-up"
          className="flex items-center justify-center rounded bg-slate-900/80 p-1.5 hover:bg-white/10"
          title="Pan forward (W)"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => controller?.rotate(-0.25, 0)}
          aria-label="Rotate right"
          data-testid="cam-rotate-right"
          className="flex items-center justify-center rounded bg-slate-900/80 p-1.5 hover:bg-white/10"
          title="Rotate right (E)"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => controller?.pan(-4, 0)}
          aria-label="Pan west"
          data-testid="cam-pan-left"
          className="flex items-center justify-center rounded bg-slate-900/80 p-1.5 hover:bg-white/10"
          title="Pan left (A)"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onReset}
          aria-label="Reset camera"
          data-testid="cam-reset"
          className="flex items-center justify-center rounded bg-violet-600/40 p-1.5 text-violet-200 hover:bg-violet-600/60"
          title="Reset view (R)"
        >
          <Crosshair className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => controller?.pan(4, 0)}
          aria-label="Pan east"
          data-testid="cam-pan-right"
          className="flex items-center justify-center rounded bg-slate-900/80 p-1.5 hover:bg-white/10"
          title="Pan right (D)"
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => controller?.rotate(0, -0.16)}
          aria-label="Tilt up"
          data-testid="cam-tilt-up"
          className="rounded bg-slate-900/80 px-1.5 py-1 hover:bg-white/10"
          title="Tilt up (Shift+Up)"
        >
          Tilt ↑
        </button>
        <button
          type="button"
          onClick={() => controller?.pan(0, -4)}
          aria-label="Pan south"
          data-testid="cam-pan-down"
          className="flex items-center justify-center rounded bg-slate-900/80 p-1.5 hover:bg-white/10"
          title="Pan back (S)"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => controller?.rotate(0, 0.16)}
          aria-label="Tilt down"
          data-testid="cam-tilt-down"
          className="rounded bg-slate-900/80 px-1.5 py-1 hover:bg-white/10"
          title="Tilt down (Shift+Down)"
        >
          Tilt ↓
        </button>
      </div>
      <div className="mt-2 border-t border-white/10 pt-1.5 text-[9px] text-slate-400">
        Left-drag: Pan · Right-drag: Rotate · Wheel: Zoom · Click: Select/Deselect
      </div>
    </div>
  );
}
