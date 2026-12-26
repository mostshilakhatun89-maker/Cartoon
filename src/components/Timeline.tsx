import React, {useEffect, useRef} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  Layers,
  Pause,
  Play,
  Plus,
  Repeat,
  SkipBack,
  SkipForward,
  Trash2,
} from 'lucide-react';
import type {BackgroundPreset, CartoonFrame} from '../types/studio';
import {drawBackground} from '../utils/backgrounds';

interface TimelineProps {
  frames: CartoonFrame[];
  activeIndex: number;
  background: BackgroundPreset;
  backgroundColor: string;
  fps: number;
  isPlaying: boolean;
  loop: boolean;
  onionSkin: boolean;
  onSelectFrame: (index: number) => void;
  onTogglePlay: () => void;
  onPrevFrame: () => void;
  onNextFrame: () => void;
  onToggleLoop: () => void;
  onChangeFps: (fps: number) => void;
  onToggleOnionSkin: () => void;
  onAddFrame: () => void;
  onDuplicateFrame: (index: number) => void;
  onDeleteFrame: (index: number) => void;
  onMoveFrame: (index: number, dir: -1 | 1) => void;
}

const FrameThumb: React.FC<{
  dataUrl: string;
  background: BackgroundPreset;
  backgroundColor: string;
}> = ({dataUrl, background, backgroundColor}) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let cancelled = false;

    const w = 160;
    const h = 90;
    drawBackground(ctx, background, w, h, backgroundColor);
    if (!dataUrl) return;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      drawBackground(ctx, background, w, h, backgroundColor);
      ctx.drawImage(img, 0, 0, w, h);
    };
    img.src = dataUrl;
    return () => {
      cancelled = true;
    };
  }, [dataUrl, background, backgroundColor]);

  return <canvas ref={ref} width={160} height={90} className="w-full h-full block" />;
};

const FPS_OPTIONS = [4, 6, 8, 12, 16, 24];

export const Timeline: React.FC<TimelineProps> = ({
  frames,
  activeIndex,
  background,
  backgroundColor,
  fps,
  isPlaying,
  loop,
  onionSkin,
  onSelectFrame,
  onTogglePlay,
  onPrevFrame,
  onNextFrame,
  onToggleLoop,
  onChangeFps,
  onToggleOnionSkin,
  onAddFrame,
  onDuplicateFrame,
  onDeleteFrame,
  onMoveFrame,
}) => {
  return (
    <section
      aria-label="Animation timeline"
      className="bg-[#FFFFFF] border-t border-[#E2DFD7] shrink-0 flex flex-col"
    >
      {/* Transport Bar */}
      <div className="h-11 px-4 border-b border-[#EFECE5] flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevFrame}
            title="Previous frame (Left Arrow)"
            aria-label="Previous frame"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#4A4842] hover:bg-[#F2F0EA] transition-colors"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            title="Play / Pause (Space)"
            aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
            className={`px-3.5 h-8 rounded-md flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isPlaying
                ? 'bg-[#181816] text-white'
                : 'bg-[#D94330] text-white hover:bg-[#BE3726]'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            onClick={onNextFrame}
            title="Next frame (Right Arrow)"
            aria-label="Next frame"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#4A4842] hover:bg-[#F2F0EA] transition-colors"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-[#E2DFD7] mx-1.5" />

          <button
            type="button"
            onClick={onToggleLoop}
            title="Toggle looping"
            aria-pressed={loop}
            className={`px-2.5 h-8 rounded-md flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              loop
                ? 'bg-[#EFECE5] text-[#181816]'
                : 'text-[#66635B] hover:bg-[#F2F0EA]'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
            Loop
          </button>

          <button
            type="button"
            onClick={onToggleOnionSkin}
            title="Toggle onion skinning"
            aria-pressed={onionSkin}
            className={`px-2.5 h-8 rounded-md flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              onionSkin
                ? 'bg-[#EDF4FF] text-[#181816]'
                : 'text-[#66635B] hover:bg-[#F2F0EA]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Onion Skin
          </button>

          <div className="w-px h-5 bg-[#E2DFD7] mx-1.5" />

          <label className="flex items-center gap-1.5 text-xs text-[#66635B] whitespace-nowrap">
            <span>Speed</span>
            <select
              value={fps}
              onChange={(e) => onChangeFps(Number(e.target.value))}
              className="h-7 px-2 rounded-md bg-[#FAF9F5] border border-[#DFDCD3] font-mono tabular-nums text-xs text-[#181816] focus:outline-none focus:ring-2 focus:ring-[#D94330]/35"
            >
              {FPS_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v} fps
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Right frame controls */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-[#66635B] font-mono tabular-nums mr-2 hidden sm:inline">
            {(frames.length / fps).toFixed(1)}s
          </span>
          <button
            type="button"
            onClick={() => onMoveFrame(activeIndex, -1)}
            disabled={activeIndex === 0}
            title="Move frame left"
            aria-label="Move frame left"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#4A4842] hover:bg-[#F2F0EA] disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onMoveFrame(activeIndex, 1)}
            disabled={activeIndex === frames.length - 1}
            title="Move frame right"
            aria-label="Move frame right"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#4A4842] hover:bg-[#F2F0EA] disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDuplicateFrame(activeIndex)}
            title="Duplicate frame"
            className="px-2.5 h-8 rounded-md flex items-center gap-1.5 text-xs font-medium text-[#4A4842] hover:bg-[#F2F0EA] whitespace-nowrap shrink-0"
          >
            <CopyPlus className="w-3.5 h-3.5" />
            Duplicate
          </button>
          <button
            type="button"
            onClick={() => onDeleteFrame(activeIndex)}
            disabled={frames.length <= 1}
            title="Delete frame"
            aria-label="Delete frame"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#8B2E22] hover:bg-[#FCECE9] disabled:opacity-30 disabled:pointer-events-none"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onAddFrame}
            className="px-3 h-8 rounded-md flex items-center gap-1 text-xs font-medium bg-[#181816] text-white hover:bg-[#32322E] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Frame
          </button>
        </div>
      </div>

      {/* Filmstrip Thumbnails */}
      <div className="h-[112px] px-4 py-2.5 flex items-center gap-2.5 overflow-x-auto scrollbar-thin bg-[#FAF9F5]">
        {frames.map((frame, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={frame.id}
              type="button"
              onClick={() => onSelectFrame(idx)}
              className={`group relative shrink-0 w-[132px] flex flex-col rounded-md overflow-hidden border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94330] ${
                isActive
                  ? 'border-[#D94330] bg-white shadow-[0_4px_12px_rgba(217,67,48,0.18)]'
                  : 'border-[#DBD7CD] bg-white hover:border-[#9E998D]'
              }`}
            >
              <div className="w-full h-[72px] overflow-hidden bg-white">
                <FrameThumb
                  dataUrl={frame.dataUrl}
                  background={background}
                  backgroundColor={backgroundColor}
                />
              </div>
              <div className="h-[18px] px-1.5 flex items-center justify-between bg-[#FFFFFF] border-t border-[#EFECE5] text-[10px] font-mono tabular-nums text-[#66635B]">
                <span className={isActive ? 'text-[#D94330] font-medium' : ''}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="font-sans truncate max-w-[82px] text-[#8A867C]">
                  {frame.caption || ''}
                </span>
              </div>
            </button>
          );
        })}

        {/* Quick trailing add tile */}
        <button
          type="button"
          onClick={onAddFrame}
          title="Add blank frame"
          className="shrink-0 w-[96px] h-[94px] rounded-md border-2 border-dashed border-[#D3CFC6] hover:border-[#D94330] hover:bg-[#FDF1EE]/60 flex flex-col items-center justify-center gap-1 text-[#66635B] hover:text-[#D94330] transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span className="text-[11px] font-medium">Add Frame</span>
        </button>
      </div>
    </section>
  );
};
