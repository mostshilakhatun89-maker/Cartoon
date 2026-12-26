import React, {useCallback, useEffect, useRef} from 'react';
import {CANVAS_HEIGHT, CANVAS_WIDTH} from '../types/studio';
import type {
  BackgroundPreset,
  BubbleStyle,
  CartoonFrame,
  StampKind,
  Tool,
} from '../types/studio';
import {drawBackground, drawSpeechBubble, drawStamp} from '../utils/backgrounds';

interface CanvasStageProps {
  frames: CartoonFrame[];
  activeIndex: number;
  background: BackgroundPreset;
  backgroundColor: string;
  tool: Tool;
  color: string;
  brushSize: number;
  opacity: number;
  shapeFill: boolean;
  bubbleText: string;
  bubbleStyle: BubbleStyle;
  bubbleScale: number;
  stampKind: StampKind;
  stampScale: number;
  onionSkin: boolean;
  showGrid: boolean;
  isPlaying: boolean;
  onCommitFrame: (frameIndex: number, dataUrl: string) => void;
  /** Increment to trigger an imperative reload from frames[activeIndex].dataUrl (e.g. Undo/Redo/Clear) */
  reloadToken: number;
}

interface Point {
  x: number;
  y: number;
}

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

function floodFillCanvas(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  fillHex: string,
  tolerance = 42
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const x0 = Math.floor(startX);
  const y0 = Math.floor(startY);
  if (x0 < 0 || y0 < 0 || x0 >= w || y0 >= h) return;

  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const startIdx = (y0 * w + x0) * 4;
  const sr = data[startIdx];
  const sg = data[startIdx + 1];
  const sb = data[startIdx + 2];
  const sa = data[startIdx + 3];
  const [fr, fg, fb, fa] = hexToRgba(fillHex);

  if (
    Math.abs(sr - fr) <= 2 &&
    Math.abs(sg - fg) <= 2 &&
    Math.abs(sb - fb) <= 2 &&
    Math.abs(sa - fa) <= 2
  ) {
    return;
  }

  const visited = new Uint8Array(w * h);
  const stack: number[] = [x0, y0];

  const matches = (idx: number) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];
    // Transparent region matches other mostly-transparent pixels
    if (sa < 25) return a < 180;
    return (
      Math.abs(r - sr) <= tolerance &&
      Math.abs(g - sg) <= tolerance &&
      Math.abs(b - sb) <= tolerance &&
      Math.abs(a - sa) <= tolerance
    );
  };

  while (stack.length > 0) {
    const y = stack.pop()!;
    const x = stack.pop()!;
    const p = y * w + x;
    if (visited[p]) continue;
    const idx = p * 4;
    if (!matches(idx)) continue;

    // Expand horizontally
    let lx = x;
    while (lx > 0 && !visited[y * w + lx - 1] && matches((y * w + lx - 1) * 4)) {
      lx--;
    }
    let rx = x;
    while (rx < w - 1 && !visited[y * w + rx + 1] && matches((y * w + rx + 1) * 4)) {
      rx++;
    }

    for (let cx = lx; cx <= rx; cx++) {
      const cp = y * w + cx;
      visited[cp] = 1;
      const cIdx = cp * 4;
      data[cIdx] = fr;
      data[cIdx + 1] = fg;
      data[cIdx + 2] = fb;
      data[cIdx + 3] = fa;

      if (y > 0 && !visited[(y - 1) * w + cx] && matches(((y - 1) * w + cx) * 4)) {
        stack.push(cx, y - 1);
      }
      if (y < h - 1 && !visited[(y + 1) * w + cx] && matches(((y + 1) * w + cx) * 4)) {
        stack.push(cx, y + 1);
      }
    }
  }

  ctx.putImageData(img, 0, 0);
}

function drawTintedFrame(
  ctx: CanvasRenderingContext2D,
  dataUrl: string,
  tintHex: string,
  alpha: number,
  cancelled: () => boolean
): void {
  if (!dataUrl) return;
  const img = new Image();
  img.onload = () => {
    if (cancelled()) return;
    const off = document.createElement('canvas');
    off.width = CANVAS_WIDTH;
    off.height = CANVAS_HEIGHT;
    const octx = off.getContext('2d')!;
    octx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = tintHex;
    octx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(off, 0, 0);
    ctx.restore();
  };
  img.src = dataUrl;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  frames,
  activeIndex,
  background,
  backgroundColor,
  tool,
  color,
  brushSize,
  opacity,
  shapeFill,
  bubbleText,
  bubbleStyle,
  bubbleScale,
  stampKind,
  stampScale,
  onionSkin,
  showGrid,
  isPlaying,
  onCommitFrame,
  reloadToken,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const onionCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const isDrawingRef = useRef(false);
  const startPointRef = useRef<Point | null>(null);
  const lastPointRef = useRef<Point | null>(null);
  const midPointRef = useRef<Point | null>(null);
  const strokeFrameIndexRef = useRef<number>(activeIndex);

  const activeFrame = frames[activeIndex];
  const prevFrame = activeIndex > 0 ? frames[activeIndex - 1] : null;
  const nextFrame = activeIndex < frames.length - 1 ? frames[activeIndex + 1] : null;

  // Render background preset
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawBackground(ctx, background, CANVAS_WIDTH, CANVAS_HEIGHT, backgroundColor);
  }, [background, backgroundColor]);

  // Render active frame image into draw canvas
  useEffect(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let isCancelled = false;

    const url = activeFrame?.dataUrl ?? '';
    if (!url) {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      return;
    }

    const img = new Image();
    img.onload = () => {
      if (isCancelled) return;
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    };
    img.src = url;

    return () => {
      isCancelled = true;
    };
  }, [activeIndex, activeFrame?.id, reloadToken, isPlaying]);

  // Render onion skin layers
  useEffect(() => {
    const canvas = onionCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    if (!onionSkin || isPlaying) return;

    let isCancelled = false;
    if (prevFrame?.dataUrl) {
      drawTintedFrame(ctx, prevFrame.dataUrl, '#2B7FFF', 0.28, () => isCancelled);
    }
    if (nextFrame?.dataUrl) {
      drawTintedFrame(ctx, nextFrame.dataUrl, '#E24A38', 0.22, () => isCancelled);
    }
    return () => {
      isCancelled = true;
    };
  }, [onionSkin, isPlaying, prevFrame?.dataUrl, nextFrame?.dataUrl, activeIndex]);

  // Clear preview canvas when switching tool/frame/play
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }, [tool, activeIndex, isPlaying]);

  const getPoint = useCallback((e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  }, []);

  const drawShape = useCallback(
    (ctx: CanvasRenderingContext2D, p1: Point, p2: Point) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.globalAlpha = opacity;
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (tool === 'line') {
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else if (tool === 'rect') {
        const x = Math.min(p1.x, p2.x);
        const y = Math.min(p1.y, p2.y);
        const w = Math.abs(p2.x - p1.x);
        const h = Math.abs(p2.y - p1.y);
        const r = Math.min(18, w / 4, h / 4);
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
        if (shapeFill) ctx.fill();
        ctx.stroke();
      } else if (tool === 'circle') {
        const cx = (p1.x + p2.x) / 2;
        const cy = (p1.y + p2.y) / 2;
        const rx = Math.abs(p2.x - p1.x) / 2;
        const ry = Math.abs(p2.y - p1.y) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        if (shapeFill) ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    },
    [color, opacity, brushSize, shapeFill, tool]
  );

  const commitCanvas = useCallback(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    onCommitFrame(strokeFrameIndexRef.current, dataUrl);
  }, [onCommitFrame]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPlaying) return;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getPoint(e);
    strokeFrameIndexRef.current = activeIndex;

    if (tool === 'fill') {
      floodFillCanvas(ctx, pt.x, pt.y, color);
      commitCanvas();
      return;
    }

    if (tool === 'bubble') {
      drawSpeechBubble(ctx, pt.x, pt.y, bubbleText, bubbleStyle, bubbleScale, color);
      commitCanvas();
      return;
    }

    if (tool === 'stamp') {
      drawStamp(ctx, stampKind, pt.x, pt.y, stampScale, color);
      commitCanvas();
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    startPointRef.current = pt;
    lastPointRef.current = pt;
    midPointRef.current = pt;

    if (tool === 'pen' || tool === 'brush' || tool === 'highlighter' || tool === 'eraser') {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const size =
        tool === 'brush'
          ? brushSize * 2.2
          : tool === 'highlighter'
          ? brushSize * 2.8
          : tool === 'eraser'
          ? brushSize * 2.4
          : brushSize;

      ctx.lineWidth = size;
      if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = tool === 'highlighter' ? Math.min(0.32, opacity) : opacity;
        ctx.strokeStyle = color;
      }

      // Draw initial dot so single taps register cleanly
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
      ctx.stroke();
      ctx.restore();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPlaying) return;
    const pt = getPoint(e);

    // Hover preview for stamp & bubble
    const pCanvas = previewCanvasRef.current;
    const pCtx = pCanvas?.getContext('2d');
    if (pCtx && !isDrawingRef.current) {
      pCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      if (tool === 'bubble') {
        pCtx.save();
        pCtx.globalAlpha = 0.72;
        drawSpeechBubble(pCtx, pt.x, pt.y, bubbleText, bubbleStyle, bubbleScale, color);
        pCtx.restore();
      } else if (tool === 'stamp') {
        pCtx.save();
        pCtx.globalAlpha = 0.72;
        drawStamp(pCtx, stampKind, pt.x, pt.y, stampScale, color);
        pCtx.restore();
      }
      return;
    }

    if (!isDrawingRef.current) return;

    if (tool === 'line' || tool === 'rect' || tool === 'circle') {
      if (pCtx && startPointRef.current) {
        pCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        drawShape(pCtx, startPointRef.current, pt);
      }
      return;
    }

    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !lastPointRef.current || !midPointRef.current) return;

    const prev = lastPointRef.current;
    const newMid = {x: (prev.x + pt.x) / 2, y: (prev.y + pt.y) / 2};

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const size =
      tool === 'brush'
        ? brushSize * 2.2
        : tool === 'highlighter'
        ? brushSize * 2.8
        : tool === 'eraser'
        ? brushSize * 2.4
        : brushSize;

    ctx.lineWidth = size;
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = tool === 'highlighter' ? Math.min(0.32, opacity) : opacity;
      ctx.strokeStyle = color;
    }

    ctx.beginPath();
    ctx.moveTo(midPointRef.current.x, midPointRef.current.y);
    ctx.quadraticCurveTo(prev.x, prev.y, newMid.x, newMid.y);
    ctx.stroke();
    ctx.restore();

    lastPointRef.current = pt;
    midPointRef.current = newMid;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    const pCanvas = previewCanvasRef.current;
    const pCtx = pCanvas?.getContext('2d');

    if ((tool === 'line' || tool === 'rect' || tool === 'circle') && startPointRef.current) {
      const pt = getPoint(e);
      const dCtx = drawCanvasRef.current?.getContext('2d');
      if (dCtx) {
        drawShape(dCtx, startPointRef.current, pt);
      }
      pCtx?.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    startPointRef.current = null;
    lastPointRef.current = null;
    midPointRef.current = null;
    commitCanvas();
  };

  const handlePointerLeave = () => {
    const pCtx = previewCanvasRef.current?.getContext('2d');
    if (pCtx && !isDrawingRef.current) {
      pCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  };

  const cursorClass = isPlaying
    ? 'cursor-default'
    : tool === 'fill'
    ? 'cursor-cell'
    : tool === 'bubble' || tool === 'stamp'
    ? 'cursor-copy'
    : 'cursor-crosshair';

  return (
    <div className="flex flex-col items-center justify-center w-full h-full px-4 py-4 md:px-8 md:py-5 overflow-hidden">
      {/* Animation Cel Sheet with Classic Peg-Bar Top Edge */}
      <div
        className="relative w-full flex flex-col bg-white rounded-md shadow-[0_14px_38px_-14px_rgba(24,24,22,0.22),0_2px_6px_rgba(24,24,22,0.06)] border border-[#DBD7CD] overflow-hidden"
        style={{maxWidth: 'min(960px, calc((100vh - 300px) * 1.7778))'}}
      >
        {/* Subtle Classic Peg-Bar Strip */}
        <div
          className="h-6 shrink-0 bg-[#FAF9F5] border-b border-[#EAE7DF] flex items-center justify-center gap-16 select-none"
          aria-hidden="true"
        >
          <span className="w-7 h-2 rounded-full bg-[#E5E2D9] border border-[#D4D0C5]" />
          <span className="w-3 h-3 rounded-full bg-[#E5E2D9] border border-[#D4D0C5]" />
          <span className="w-7 h-2 rounded-full bg-[#E5E2D9] border border-[#D4D0C5]" />
        </div>

        {/* 16:9 Layered Stage */}
        <div className="relative w-full aspect-video checker-bg overflow-hidden">
          <canvas
            ref={bgCanvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          <canvas
            ref={onionCanvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          <canvas
            ref={drawCanvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* Safe-zone thirds guide overlay */}
          {showGrid && !isPlaying && (
            <svg
              viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <line x1={CANVAS_WIDTH / 3} y1={0} x2={CANVAS_WIDTH / 3} y2={CANVAS_HEIGHT} stroke="rgba(24,24,22,0.16)" strokeWidth={1.5} strokeDasharray="6 6" />
              <line x1={(CANVAS_WIDTH * 2) / 3} y1={0} x2={(CANVAS_WIDTH * 2) / 3} y2={CANVAS_HEIGHT} stroke="rgba(24,24,22,0.16)" strokeWidth={1.5} strokeDasharray="6 6" />
              <line x1={0} y1={CANVAS_HEIGHT / 3} x2={CANVAS_WIDTH} y2={CANVAS_HEIGHT / 3} stroke="rgba(24,24,22,0.16)" strokeWidth={1.5} strokeDasharray="6 6" />
              <line x1={0} y1={(CANVAS_HEIGHT * 2) / 3} x2={CANVAS_WIDTH} y2={(CANVAS_HEIGHT * 2) / 3} stroke="rgba(24,24,22,0.16)" strokeWidth={1.5} strokeDasharray="6 6" />
              <rect x={48} y={27} width={CANVAS_WIDTH - 96} height={CANVAS_HEIGHT - 54} fill="none" stroke="rgba(217,67,48,0.2)" strokeWidth={1.5} />
            </svg>
          )}

          {/* Interactive overlay canvas */}
          <canvas
            ref={previewCanvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerLeave}
            className={`absolute inset-0 w-full h-full touch-none ${cursorClass}`}
          />
        </div>
      </div>

      {/* Quiet unboxed frame metadata strip underneath sheet */}
      <div className="mt-2.5 flex items-center gap-3 text-xs text-[#66635B] font-mono tabular-nums select-none">
        <span>
          Frame {String(activeIndex + 1).padStart(2, '0')} / {String(frames.length).padStart(2, '0')}
        </span>
        <span aria-hidden="true">·</span>
        <span>960 × 540</span>
        {onionSkin && !isPlaying && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-sans text-[#2B7FFF]">Prev tinted blue</span>
            <span className="font-sans text-[#D94330]">Next tinted red</span>
          </>
        )}
      </div>
    </div>
  );
};
