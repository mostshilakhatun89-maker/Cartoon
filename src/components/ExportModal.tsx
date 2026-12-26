import React, {useEffect, useRef, useState} from 'react';
import {Download, FileJson, Film, Grid2X2, Image as ImageIcon, X} from 'lucide-react';
import type {CartoonProject} from '../types/studio';
import {drawBackground} from '../utils/backgrounds';
import {
  exportAnimatedGIF,
  exportAnimatedWebM,
  exportCurrentFramePNG,
  exportProjectJSON,
  exportSpriteSheetPNG,
} from '../utils/export';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: CartoonProject;
  activeIndex: number;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  project,
  activeIndex,
}) => {
  const previewRef = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setStatusMessage(null);
      setErrorMessage(null);
      setBusy(null);
      setProgress(0);
      return;
    }

    const canvas = previewRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 480;
    const h = 270;
    let cancelled = false;
    let frameIdx = 0;

    const imgs: HTMLImageElement[] = project.frames.map((f) => {
      const img = new Image();
      img.src = f.dataUrl;
      return img;
    });

    const render = () => {
      if (cancelled) return;
      drawBackground(ctx, project.background, w, h, project.backgroundColor);
      const img = imgs[frameIdx];
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, 0, 0, w, h);
      }
      frameIdx = (frameIdx + 1) % imgs.length;
    };

    render();
    const timer = window.setInterval(render, Math.max(40, Math.round(1000 / project.fps)));

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isOpen, project]);

  if (!isOpen) return null;

  const runExport = async (key: string, label: string, fn: () => Promise<void> | void) => {
    setBusy(key);
    setProgress(0);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await fn();
      setStatusMessage(`${label} downloaded.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181816]/45 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div
        className="w-full max-w-[580px] bg-[#FAF9F5] rounded-xl border border-[#DFDCD3] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-white border-b border-[#E2DFD7] flex items-center justify-between">
          <div>
            <h2
              id="export-modal-title"
              className="font-display text-xl font-bold text-[#181816]"
            >
              Export Cartoon
            </h2>
            <p className="text-xs text-[#66635B] mt-0.5 font-mono tabular-nums">
              {project.title} · {project.frames.length} frames · {project.fps} fps
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#66635B] hover:bg-[#F2F0EA] hover:text-[#181816]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto scrollbar-thin">
          {/* Live looping preview */}
          <div className="rounded-lg overflow-hidden border border-[#DFDCD3] bg-white">
            <canvas
              ref={previewRef}
              width={480}
              height={270}
              className="w-full aspect-video block"
            />
          </div>

          {busy && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#181816]">
                <span>Rendering {busy.toUpperCase()}...</span>
                <span className="font-mono tabular-nums">{progress}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#E6E3DA] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D94330] transition-all duration-150"
                  style={{width: `${progress}%`}}
                />
              </div>
            </div>
          )}

          {statusMessage && (
            <div className="px-3 py-2 rounded-md bg-[#EBF7EE] border border-[#BFE2C8] text-xs text-[#1E5C2E]">
              {statusMessage}
            </div>
          )}

          {errorMessage && (
            <div className="px-3 py-2 rounded-md bg-[#FCECE9] border border-[#EABAB2] text-xs text-[#8B2E22]">
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() =>
                runExport('gif', 'Animated GIF', () =>
                  exportAnimatedGIF(project, setProgress)
                )
              }
              className="p-3.5 rounded-lg bg-[#D94330] hover:bg-[#BE3726] disabled:opacity-60 text-white text-left flex items-start gap-3 transition-colors"
            >
              <Download className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold">Animated GIF</div>
                <div className="text-[11px] text-white/80 mt-0.5">
                  Looping 480×270 image
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={busy !== null}
              onClick={() =>
                runExport('webm', 'WebM video', () =>
                  exportAnimatedWebM(project, 2, setProgress)
                )
              }
              className="p-3.5 rounded-lg bg-[#181816] hover:bg-[#32322E] disabled:opacity-60 text-white text-left flex items-start gap-3 transition-colors"
            >
              <Film className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold">WebM Video</div>
                <div className="text-[11px] text-white/75 mt-0.5">
                  HD 2-loop video clip
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={busy !== null}
              onClick={() =>
                runExport('sheet', 'Sprite sheet PNG', () =>
                  exportSpriteSheetPNG(project)
                )
              }
              className="p-3.5 rounded-lg border border-[#DFDCD3] bg-white hover:bg-[#F2F0EA] disabled:opacity-60 text-[#181816] text-left flex items-start gap-3 transition-colors"
            >
              <Grid2X2 className="w-4 h-4 mt-0.5 shrink-0 text-[#4A4842]" />
              <div>
                <div className="text-sm font-semibold">Sprite Sheet PNG</div>
                <div className="text-[11px] text-[#66635B] mt-0.5">
                  All frames in one grid
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={busy !== null}
              onClick={() =>
                runExport('frame', 'Frame PNG', () =>
                  exportCurrentFramePNG(project, activeIndex)
                )
              }
              className="p-3.5 rounded-lg border border-[#DFDCD3] bg-white hover:bg-[#F2F0EA] disabled:opacity-60 text-[#181816] text-left flex items-start gap-3 transition-colors"
            >
              <ImageIcon className="w-4 h-4 mt-0.5 shrink-0 text-[#4A4842]" />
              <div>
                <div className="text-sm font-semibold">Current Frame PNG</div>
                <div className="text-[11px] text-[#66635B] mt-0.5">
                  Full 960×540 snapshot
                </div>
              </div>
            </button>
          </div>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              runExport('json', 'Project backup', () => exportProjectJSON(project))
            }
            className="w-full py-2.5 px-4 rounded-md border border-[#DFDCD3] bg-white hover:bg-[#F2F0EA] text-xs font-medium text-[#4A4842] flex items-center justify-center gap-2 transition-colors"
          >
            <FileJson className="w-4 h-4" />
            Save Project Backup (.json)
          </button>
        </div>
      </div>
    </div>
  );
};
