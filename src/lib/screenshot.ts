import type { CameraController, Vec3 } from '../types';

export interface SpatialScreenshotOptions {
  appName: string;
  subtitleParts?: string[];
  cameraController: CameraController | null;
  captureFrame: (() => Promise<string | null>) | null;
  filenamePrefix?: string;
  forceDownload?: boolean;
  onToast: (text: string, color: string) => void;
}

export async function captureSpatialScreenshot({
  appName,
  subtitleParts = [],
  cameraController,
  captureFrame,
  filenamePrefix,
  forceDownload = false,
  onToast,
}: SpatialScreenshotOptions): Promise<void> {
  const src = document.querySelector<HTMLCanvasElement>('canvas');
  if (!src || src.width === 0 || src.height === 0) {
    onToast('No 3D canvas visible', '#f59e0b');
    return;
  }

  const out = document.createElement('canvas');
  let capturedImg: HTMLImageElement | null = null;
  const dataUrl = captureFrame ? await captureFrame() : null;
  if (dataUrl) {
    capturedImg = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  }

  out.width = capturedImg?.naturalWidth || src.width;
  out.height = capturedImg?.naturalHeight || src.height;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    onToast('Screenshot failed (no 2D context)', '#f43f5e');
    return;
  }
  ctx.drawImage(capturedImg ?? src, 0, 0);

  const parts = [appName, ...subtitleParts.filter(Boolean)];
  const cam = cameraController?.getState();
  if (cam) {
    const fmt = (v: Vec3) => v.map((n) => n.toFixed(1)).join(',');
    parts.push(`cam [${fmt(cam.position)}] → [${fmt(cam.target)}]`);
  }
  const etTime =
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date()) + ' ET';
  parts.push(etTime);
  const label = parts.join(' · ');

  const fontSize = Math.max(12, Math.round(out.height * 0.015));
  ctx.font = `500 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const padX = Math.round(fontSize * 0.85);
  const padY = Math.round(fontSize * 0.45);
  const textW = ctx.measureText(label).width;
  const boxW = Math.min(out.width - 24, textW + padX * 2);
  const boxH = fontSize + padY * 2;
  const x = 14;
  const y = out.height - boxH - 14;

  ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, Math.round(fontSize * 0.45));
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + padX, y + boxH / 2 + 1, boxW - padX * 2);

  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'));
  if (!blob) {
    onToast('Screenshot export failed', '#f43f5e');
    return;
  }

  const now = new Date();
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}-${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;
  const slug = (filenamePrefix || appName).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  const filename = `${slug}-${stamp}.png`;

  const downloadPng = () => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast(`Saved ${filename}`, '#22d3ee');
  };

  if (!forceDownload && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      onToast('Screenshot copied (Ctrl+V to paste · Shift+Click to save PNG)', '#10b981');
      return;
    } catch {
      // Fall back to file download if clipboard permission is unavailable
    }
  }
  downloadPng();
}
