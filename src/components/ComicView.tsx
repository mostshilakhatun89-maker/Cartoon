import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Download} from 'lucide-react';
import type {CartoonProject, ComicLayout} from '../types/studio';
import {drawBackground} from '../utils/backgrounds';
import {exportComicStripPNG} from '../utils/export';

interface ComicViewProps {
  project: CartoonProject;
  onUpdateComicMeta: (title: string, layout: ComicLayout) => void;
  onUpdateFrameCaption: (frameIndex: number, caption: string) => void;
}

const LAYOUT_OPTIONS: {id: ComicLayout; label: string; count: number}[] = [
  {id: '2-panel', label: '2-Panel', count: 2},
  {id: '4-grid', label: '4-Grid', count: 4},
  {id: '6-strip', label: '6-Strip', count: 6},
];

const PanelPreview: React.FC<{
  project: CartoonProject;
  frameIndex: number;
  caption: string;
}> = ({project, frameIndex, caption}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = project.frames[frameIndex] ?? project.frames[0];

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let cancelled = false;

    const w = 640;
    const h = 360;
    drawBackground(ctx, project.background, w, h, project.backgroundColor);

    const drawOverlay = () => {
      const cap = caption.trim();
      if (!cap) return;
      ctx.save();
      ctx.font = '600 20px "DM Sans", sans-serif';
      const pad = 12;
      const metrics = ctx.measureText(cap);
      const boxW = Math.min(w - 28, metrics.width + pad * 2);
      const boxH = 38;
      ctx.fillStyle = '#FFF5B8';
      ctx.strokeStyle = '#181816';
      ctx.lineWidth = 3;
      ctx.fillRect(14, h - boxH - 12, boxW, boxH);
      ctx.strokeRect(14, h - boxH - 12, boxW, boxH);
      ctx.fillStyle = '#181816';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(cap, 14 + pad, h - boxH / 2 - 11, w - 52);
      ctx.restore();
    };

    if (!frame?.dataUrl) {
      drawOverlay();
      return;
    }

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      drawBackground(ctx, project.background, w, h, project.backgroundColor);
      ctx.drawImage(img, 0, 0, w, h);
      drawOverlay();
    };
    img.src = frame.dataUrl;

    return () => {
      cancelled = true;
    };
  }, [project.background, project.backgroundColor, frame?.dataUrl, caption]);

  return (
    <canvas
      ref={ref}
      width={640}
      height={360}
      className="w-full aspect-video block border-[3px] border-[#181816] bg-white"
    />
  );
};

export const ComicView: React.FC<ComicViewProps> = ({
  project,
  onUpdateComicMeta,
  onUpdateFrameCaption,
}) => {
  const layout: ComicLayout = project.comicLayout ?? '4-grid';
  const comicTitle = project.comicTitle ?? project.title;
  const panelCount = layout === '2-panel' ? 2 : layout === '4-grid' ? 4 : 6;

  const defaultIndices = useMemo(() => {
    const total = project.frames.length;
    if (total <= panelCount) {
      return Array.from({length: panelCount}, (_, i) => i % total);
    }
    return Array.from({length: panelCount}, (_, i) =>
      Math.round((i * (total - 1)) / Math.max(1, panelCount - 1))
    );
  }, [project.id, project.frames.length, panelCount]);

  const [panelIndices, setPanelIndices] = useState<number[]>(defaultIndices);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setPanelIndices(defaultIndices);
  }, [defaultIndices]);

  const activeCaptions = panelIndices.map(
    (fIdx) => project.frames[fIdx]?.caption ?? ''
  );

  const handleDownload = async () => {
    setExporting(true);
    try {
      await exportComicStripPNG(
        project,
        layout,
        comicTitle,
        panelIndices,
        activeCaptions
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
      {/* Left: Live Comic Page Sheet */}
      <div className="flex-1 studio-desk-bg overflow-y-auto scrollbar-thin p-6 md:p-10 flex items-start justify-center">
        <div className="w-full max-w-[920px] bg-[#FFFDF8] border border-[#D4D0C5] shadow-[0_18px_42px_-16px_rgba(24,24,22,0.2)] p-6 md:p-10">
          {comicTitle.trim() && (
            <div className="pb-4 mb-6 border-b-[3px] border-[#181816] text-center">
              <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#181816] [text-wrap:balance]">
                {comicTitle}
              </h2>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {panelIndices.slice(0, panelCount).map((fIdx, slot) => (
              <div key={slot} className="space-y-1">
                <PanelPreview
                  project={project}
                  frameIndex={fIdx}
                  caption={project.frames[fIdx]?.caption ?? ''}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Comic Layout Controls */}
      <aside className="w-full lg:w-[300px] shrink-0 bg-[#FFFFFF] border-t lg:border-t-0 lg:border-l border-[#E2DFD7] flex flex-col overflow-y-auto scrollbar-thin">
        <div className="p-5 border-b border-[#EAE7DF] space-y-4">
          <h2 className="text-sm font-semibold text-[#181816]">Comic Page Setup</h2>

          <div>
            <label
              htmlFor="comic-title-input"
              className="block text-xs text-[#66635B] mb-1.5"
            >
              Strip Title
            </label>
            <input
              id="comic-title-input"
              type="text"
              value={comicTitle}
              onChange={(e) => onUpdateComicMeta(e.target.value, layout)}
              placeholder="My Comic Strip"
              className="w-full px-3 py-1.5 text-sm bg-[#FAF9F5] border border-[#DFDCD3] rounded-md text-[#181816] focus:outline-none focus:ring-2 focus:ring-[#D94330]/35 focus:border-[#D94330]"
            />
          </div>

          <div>
            <span className="block text-xs text-[#66635B] mb-1.5">Panel Layout</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#F2F0EA] rounded-md">
              {LAYOUT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateComicMeta(comicTitle, opt.id)}
                  className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    layout === opt.id
                      ? 'bg-white text-[#181816] shadow-sm'
                      : 'text-[#66635B] hover:text-[#181816]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={handleDownload}
            className="w-full py-2.5 px-4 rounded-md bg-[#D94330] hover:bg-[#BE3726] disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            {exporting ? 'Preparing PNG...' : 'Download Comic PNG'}
          </button>
        </div>

        {/* Panel selectors & captions */}
        <div className="p-5 space-y-4">
          <h3 className="text-xs font-semibold text-[#181816]">Panels &amp; Captions</h3>
          {panelIndices.slice(0, panelCount).map((fIdx, slot) => (
            <div key={slot} className="space-y-1.5 pb-3 border-b border-[#EFECE5] last:border-b-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#181816]">
                  Panel {slot + 1}
                </span>
                <select
                  value={fIdx}
                  onChange={(e) => {
                    const next = [...panelIndices];
                    next[slot] = Number(e.target.value);
                    setPanelIndices(next);
                  }}
                  className="text-xs px-2 py-1 rounded bg-[#FAF9F5] border border-[#DFDCD3] font-mono tabular-nums text-[#181816]"
                >
                  {project.frames.map((fr, idx) => (
                    <option key={fr.id} value={idx}>
                      Frame {String(idx + 1).padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={project.frames[fIdx]?.caption ?? ''}
                onChange={(e) => onUpdateFrameCaption(fIdx, e.target.value)}
                placeholder="Optional caption..."
                maxLength={60}
                className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F5] border border-[#DFDCD3] rounded-md text-[#181816] focus:outline-none focus:ring-2 focus:ring-[#D94330]/35"
              />
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
};
