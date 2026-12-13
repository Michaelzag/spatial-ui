import type { CameraControlSettings } from '../types.js';
import { CAMERA_SETTINGS_LIMITS } from '../settings/cameraSettings.js';

export interface SliderRowProps {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  readout: string;
  testId: string;
  accentClass?: string;
  onChange: (next: number) => void;
}

export function SliderRow({
  label,
  hint,
  value,
  min,
  max,
  step,
  readout,
  testId,
  accentClass = 'accent-violet-500',
  onChange,
}: SliderRowProps) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-200">{label}</span>
        <span className="font-mono text-[11px] text-cyan-300">{readout}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        data-testid={testId}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`h-1.5 w-full cursor-pointer ${accentClass}`}
      />
      {hint && <div className="text-[10px] text-slate-400">{hint}</div>}
    </label>
  );
}

export interface ToggleRowProps {
  label: string;
  hint?: string;
  checked: boolean;
  testId: string;
  activeClass?: string;
  onChange: (next: boolean) => void;
}

export function ToggleRow({
  label,
  hint,
  checked,
  testId,
  activeClass = 'border-violet-400/60 bg-violet-600/80',
  onChange,
}: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <div className="min-w-0">
        <div className="text-xs font-medium text-slate-200">{label}</div>
        {hint && <div className="text-[10px] text-slate-400">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        data-testid={testId}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition ${
          checked ? activeClass : 'border-white/15 bg-slate-800/90'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

export interface CameraSettingsSectionProps {
  settings: CameraControlSettings;
  onChange: (patch: Partial<CameraControlSettings>) => void;
  accentClass?: string;
  activeToggleClass?: string;
}

export function CameraSettingsSection({
  settings,
  onChange,
  accentClass,
  activeToggleClass,
}: CameraSettingsSectionProps) {
  return (
    <section className="space-y-3">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
        Camera &amp; Mouse
      </div>
      <div className="space-y-3 rounded-xl border border-white/10 bg-slate-900/55 p-3">
        <SliderRow
          label="Zoom Sensitivity"
          hint="Scroll wheel and +/- zoom speed (lower = gentler)"
          value={settings.zoomSpeed}
          min={CAMERA_SETTINGS_LIMITS.zoomSpeed.min}
          max={CAMERA_SETTINGS_LIMITS.zoomSpeed.max}
          step={CAMERA_SETTINGS_LIMITS.zoomSpeed.step}
          readout={`${settings.zoomSpeed.toFixed(2)}×`}
          testId="setting-zoom-speed"
          accentClass={accentClass}
          onChange={(v) => onChange({ zoomSpeed: v })}
        />
        <SliderRow
          label="Pan Speed"
          hint="Left-click drag and WASD / Arrow movement speed"
          value={settings.panSpeed}
          min={CAMERA_SETTINGS_LIMITS.panSpeed.min}
          max={CAMERA_SETTINGS_LIMITS.panSpeed.max}
          step={CAMERA_SETTINGS_LIMITS.panSpeed.step}
          readout={`${settings.panSpeed.toFixed(1)}×`}
          testId="setting-pan-speed"
          accentClass={accentClass}
          onChange={(v) => onChange({ panSpeed: v })}
        />
        <SliderRow
          label="Orbit / Rotate Speed"
          hint="Right-click drag and Q/E rotation speed"
          value={settings.rotateSpeed}
          min={CAMERA_SETTINGS_LIMITS.rotateSpeed.min}
          max={CAMERA_SETTINGS_LIMITS.rotateSpeed.max}
          step={CAMERA_SETTINGS_LIMITS.rotateSpeed.step}
          readout={`${settings.rotateSpeed.toFixed(1)}×`}
          testId="setting-rotate-speed"
          accentClass={accentClass}
          onChange={(v) => onChange({ rotateSpeed: v })}
        />
        <SliderRow
          label="Camera Smoothing (Damping)"
          hint="Lower = silkier glide · Higher = snappier stop"
          value={settings.dampingFactor}
          min={CAMERA_SETTINGS_LIMITS.dampingFactor.min}
          max={CAMERA_SETTINGS_LIMITS.dampingFactor.max}
          step={CAMERA_SETTINGS_LIMITS.dampingFactor.step}
          readout={settings.dampingFactor.toFixed(2)}
          testId="setting-damping"
          accentClass={accentClass}
          onChange={(v) => onChange({ dampingFactor: v })}
        />
        <SliderRow
          label="Fly-To Transition Speed"
          hint="How fast the camera glides when jumping to items"
          value={settings.flySpeed}
          min={CAMERA_SETTINGS_LIMITS.flySpeed.min}
          max={CAMERA_SETTINGS_LIMITS.flySpeed.max}
          step={CAMERA_SETTINGS_LIMITS.flySpeed.step}
          readout={`${settings.flySpeed.toFixed(1)}×`}
          testId="setting-fly-speed"
          accentClass={accentClass}
          onChange={(v) => onChange({ flySpeed: v })}
        />
        <div className="border-t border-white/10 pt-2 space-y-1">
          <ToggleRow
            label="Invert Scroll Zoom"
            hint="Flip wheel up/down zoom direction"
            checked={settings.invertZoom}
            testId="setting-invert-zoom"
            activeClass={activeToggleClass}
            onChange={(v) => onChange({ invertZoom: v })}
          />
          <ToggleRow
            label="Invert Orbit Direction"
            hint="Reverse right-drag rotation direction"
            checked={settings.invertOrbit}
            testId="setting-invert-orbit"
            activeClass={activeToggleClass}
            onChange={(v) => onChange({ invertOrbit: v })}
          />
        </div>
      </div>
    </section>
  );
}
