import {CANVAS_HEIGHT, CANVAS_WIDTH} from '../types/studio';
import type {CartoonProject, ComicLayout} from '../types/studio';
import {drawBackground} from './backgrounds';

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function safeFileName(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'celbox-cartoon'
  );
}

export async function compositeFrameCanvas(
  project: CartoonProject,
  frameDataUrl: string,
  width = CANVAS_WIDTH,
  height = CANVAS_HEIGHT
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  drawBackground(ctx, project.background, width, height, project.backgroundColor);
  if (frameDataUrl) {
    const img = await loadImage(frameDataUrl);
    ctx.drawImage(img, 0, 0, width, height);
  }
  return canvas;
}

export async function exportCurrentFramePNG(
  project: CartoonProject,
  frameIndex: number
): Promise<void> {
  const frame = project.frames[frameIndex];
  if (!frame) return;
  const canvas = await compositeFrameCanvas(project, frame.dataUrl);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png')
  );
  if (blob) {
    downloadBlob(blob, `${safeFileName(project.title)}-frame-${String(frameIndex + 1).padStart(2, '0')}.png`);
  }
}

export async function exportSpriteSheetPNG(project: CartoonProject): Promise<void> {
  const count = project.frames.length;
  const cols = Math.min(count, 4);
  const rows = Math.ceil(count / cols);
  const cellW = 480;
  const cellH = 270;

  const sheet = document.createElement('canvas');
  sheet.width = cols * cellW;
  sheet.height = rows * cellH;
  const ctx = sheet.getContext('2d')!;

  for (let i = 0; i < count; i++) {
    const frameCanvas = await compositeFrameCanvas(
      project,
      project.frames[i].dataUrl,
      cellW,
      cellH
    );
    const col = i % cols;
    const row = Math.floor(i / cols);
    ctx.drawImage(frameCanvas, col * cellW, row * cellH);
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    sheet.toBlob(resolve, 'image/png')
  );
  if (blob) {
    downloadBlob(blob, `${safeFileName(project.title)}-spritesheet.png`);
  }
}

export async function exportComicStripPNG(
  project: CartoonProject,
  layout: ComicLayout,
  comicTitle: string,
  panelIndices: number[],
  captions: string[]
): Promise<void> {
  const count = layout === '2-panel' ? 2 : layout === '4-grid' ? 4 : 6;
  const cols = 2;
  const rows = count / cols;
  const panelW = 640;
  const panelH = 360;
  const gutter = 26;
  const margin = 44;
  const headerH = comicTitle.trim() ? 92 : 0;

  const canvas = document.createElement('canvas');
  canvas.width = margin * 2 + cols * panelW + (cols - 1) * gutter;
  canvas.height = margin * 2 + headerH + rows * panelH + (rows - 1) * gutter;
  const ctx = canvas.getContext('2d')!;

  // Warm comic book paper sheet
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (comicTitle.trim()) {
    ctx.fillStyle = '#181816';
    ctx.font = '700 54px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(comicTitle.trim(), canvas.width / 2, margin + 28);

    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(margin, margin + headerH - 22);
    ctx.lineTo(canvas.width - margin, margin + headerH - 22);
    ctx.stroke();
  }

  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = margin + col * (panelW + gutter);
    const y = margin + headerH + row * (panelH + gutter);

    const fIdx = panelIndices[i] ?? 0;
    const frame = project.frames[fIdx] ?? project.frames[0];
    const panelCanvas = await compositeFrameCanvas(
      project,
      frame?.dataUrl ?? '',
      panelW,
      panelH
    );

    ctx.drawImage(panelCanvas, x, y);

    // Classic caption strip at bottom if caption exists
    const cap = (captions[i] ?? '').trim();
    if (cap) {
      ctx.save();
      ctx.font = '600 20px "DM Sans", sans-serif';
      const pad = 12;
      const metrics = ctx.measureText(cap);
      const boxW = Math.min(panelW - 28, metrics.width + pad * 2);
      const boxH = 38;
      ctx.fillStyle = '#FFF5B8';
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 3;
      ctx.fillRect(x + 14, y + panelH - boxH - 12, boxW, boxH);
      ctx.strokeRect(x + 14, y + panelH - boxH - 12, boxW, boxH);
      ctx.fillStyle = '#181816';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(cap, x + 14 + pad, y + panelH - boxH / 2 - 11, panelW - 52);
      ctx.restore();
    }

    // Crisp comic ink border
    ctx.strokeStyle = '#181816';
    ctx.lineWidth = 5;
    ctx.strokeRect(x, y, panelW, panelH);
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png')
  );
  if (blob) {
    downloadBlob(blob, `${safeFileName(comicTitle || project.title)}-comic.png`);
  }
}

export function exportProjectJSON(project: CartoonProject): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: 'application/json',
  });
  downloadBlob(blob, `${safeFileName(project.title)}.celbox.json`);
}

export function parseProjectJSON(jsonText: string): CartoonProject {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed.title !== 'string' || !Array.isArray(parsed.frames) || parsed.frames.length === 0) {
    throw new Error('This file is not a valid Celbox cartoon project.');
  }
  return {
    ...parsed,
    id: `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    updatedAt: Date.now(),
  };
}

/**
 * Pure TypeScript WebM video exporter using canvas.captureStream + MediaRecorder.
 */
export async function exportAnimatedWebM(
  project: CartoonProject,
  loops = 2,
  onProgress?: (pct: number) => void
): Promise<void> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Your browser does not support WebM recording.');
  }
  const width = 640;
  const height = 360;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const renderedFrames: HTMLCanvasElement[] = [];
  for (let i = 0; i < project.frames.length; i++) {
    renderedFrames.push(
      await compositeFrameCanvas(project, project.frames[i].dataUrl, width, height)
    );
    onProgress?.(Math.round(((i + 1) / project.frames.length) * 35));
  }

  const stream = canvas.captureStream(project.fps);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, {mimeType, videoBitsPerSecond: 2_500_000});
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, {type: 'video/webm'}));
    recorder.onerror = () => reject(new Error('Failed to record animation.'));
  });

  recorder.start();
  const totalSteps = renderedFrames.length * loops;
  const frameDurationMs = Math.max(40, Math.round(1000 / project.fps));
  for (let step = 0; step < totalSteps; step++) {
    const fc = renderedFrames[step % renderedFrames.length];
    ctx.drawImage(fc, 0, 0);
    onProgress?.(35 + Math.round(((step + 1) / totalSteps) * 65));
    await new Promise((r) => setTimeout(r, frameDurationMs));
  }
  recorder.stop();
  const blob = await done;
  downloadBlob(blob, `${safeFileName(project.title)}.webm`);
}

/**
 * Zero-dependency GIF89a animated GIF encoder using a 256-color RGB 3-3-2 palette
 * and standard LZW compression. Works reliably across all browsers with no workers.
 */
export async function exportAnimatedGIF(
  project: CartoonProject,
  onProgress?: (pct: number) => void
): Promise<void> {
  const width = 480;
  const height = 270;
  const delayCs = Math.max(4, Math.round(100 / project.fps));

  const bytes: number[] = [];
  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
  };
  const pushU16 = (v: number) => {
    bytes.push(v & 0xff, (v >> 8) & 0xff);
  };

  // Header
  pushStr('GIF89a');
  pushU16(width);
  pushU16(height);
  // Global color table flag=1, color res=7, sort=0, size=7 (256 colors)
  bytes.push(0xf7, 0, 0);

  // Build fixed 256-color RGB332 global palette
  for (let i = 0; i < 256; i++) {
    const r = ((i >> 5) & 0x07) * 255 / 7;
    const g = ((i >> 2) & 0x07) * 255 / 7;
    const b = (i & 0x03) * 255 / 3;
    bytes.push(Math.round(r), Math.round(g), Math.round(b));
  }

  // Netscape 2.0 looping extension (infinite loop)
  bytes.push(0x21, 0xff, 0x0b);
  pushStr('NETSCAPE2.0');
  bytes.push(0x03, 0x01, 0x00, 0x00, 0x00);

  for (let f = 0; f < project.frames.length; f++) {
    const fc = await compositeFrameCanvas(
      project,
      project.frames[f].dataUrl,
      width,
      height
    );
    const ctx = fc.getContext('2d')!;
    const rgba = ctx.getImageData(0, 0, width, height).data;
    const indices = new Uint8Array(width * height);
    for (let i = 0; i < indices.length; i++) {
      const o = i * 4;
      const r3 = Math.min(7, Math.floor((rgba[o] * 8) / 256));
      const g3 = Math.min(7, Math.floor((rgba[o + 1] * 8) / 256));
      const b2 = Math.min(3, Math.floor((rgba[o + 2] * 4) / 256));
      indices[i] = (r3 << 5) | (g3 << 2) | b2;
    }

    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04, 0x04);
    pushU16(delayCs);
    bytes.push(0x00, 0x00);

    // Image Descriptor
    bytes.push(0x2c);
    pushU16(0);
    pushU16(0);
    pushU16(width);
    pushU16(height);
    bytes.push(0x00);

    // LZW encoded pixel data
    const minCodeSize = 8;
    bytes.push(minCodeSize);
    const encoded = lzwEncode(indices, minCodeSize);
    let pos = 0;
    while (pos < encoded.length) {
      const len = Math.min(255, encoded.length - pos);
      bytes.push(len);
      for (let j = 0; j < len; j++) bytes.push(encoded[pos + j]);
      pos += len;
    }
    bytes.push(0x00);

    onProgress?.(Math.round(((f + 1) / project.frames.length) * 100));
    // Yield to browser between frames
    await new Promise((r) => setTimeout(r, 0));
  }

  // Trailer
  bytes.push(0x3b);
  const blob = new Blob([new Uint8Array(bytes)], {type: 'image/gif'});
  downloadBlob(blob, `${safeFileName(project.title)}.gif`);
}

function lzwEncode(pixels: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const output: number[] = [];

  let bitBuffer = 0;
  let bitCount = 0;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;

  const writeBits = (code: number, size: number) => {
    bitBuffer |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      output.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  let dict = new Map<number, number>();
  const resetDict = () => {
    dict = new Map();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  writeBits(clearCode, codeSize);
  let prefix = pixels[0];

  for (let i = 1; i < pixels.length; i++) {
    const k = pixels[i];
    const key = (prefix << 8) | k;
    const found = dict.get(key);
    if (found !== undefined) {
      prefix = found;
    } else {
      writeBits(prefix, codeSize);
      if (nextCode < 4096) {
        dict.set(key, nextCode++);
        if (nextCode > 1 << codeSize && codeSize < 12) {
          codeSize++;
        }
      } else {
        writeBits(clearCode, codeSize);
        resetDict();
      }
      prefix = k;
    }
  }

  writeBits(prefix, codeSize);
  writeBits(eoiCode, codeSize);
  if (bitCount > 0) {
    output.push(bitBuffer & 0xff);
  }
  return output;
}
