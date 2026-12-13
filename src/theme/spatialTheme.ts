import type { SpatialTheme } from '../types';

export const COSMIC_THEME: SpatialTheme = {
  id: 'cosmic',
  bgHex: '#020617',
  fogHex: '#020617',
  gridPrimaryHex: '#38bdf8',
  gridAccentHex: '#8b5cf6',
  accentHex: '#a78bfa',
  glassBg: 'rgba(11, 18, 36, 0.78)',
  glassStrongBg: 'rgba(8, 13, 28, 0.90)',
  glassBorder: 'rgba(148, 163, 184, 0.18)',
};

export const STUDIO_THEME: SpatialTheme = {
  id: 'studio',
  bgHex: '#090d16',
  fogHex: '#090d16',
  gridPrimaryHex: '#34d399',
  gridAccentHex: '#f59e0b',
  accentHex: '#10b981',
  glassBg: 'rgba(15, 23, 38, 0.80)',
  glassStrongBg: 'rgba(10, 16, 28, 0.92)',
  glassBorder: 'rgba(148, 163, 184, 0.20)',
};

export function applySpatialThemeVars(theme: SpatialTheme, target?: HTMLElement): void {
  const el = target ?? (typeof document !== 'undefined' ? document.documentElement : null);
  if (!el) return;
  el.style.setProperty('--spatial-bg', theme.bgHex);
  el.style.setProperty('--spatial-accent', theme.accentHex);
  el.style.setProperty('--spatial-glass-bg', theme.glassBg);
  el.style.setProperty('--spatial-glass-strong-bg', theme.glassStrongBg);
  el.style.setProperty('--spatial-glass-border', theme.glassBorder);
}
