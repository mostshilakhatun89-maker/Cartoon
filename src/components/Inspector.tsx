import React from 'react';
import {Copy, FlipHorizontal, Grid3X3, Layers, Trash2} from 'lucide-react';
import {BACKGROUND_OPTIONS, STAMP_OPTIONS} from '../types/studio';
import type {
  BackgroundPreset,
  BubbleStyle,
  StampKind,
  Tool,
} from '../types/studio';

interface InspectorProps {
  projectTitle: string;
  onChangeTitle: (title: string) => void;
  activeTool: Tool;
  brushSize: number;
  onChangeBrushSize: (size: number) => void;
  opacity: number;
  onChangeOpacity: (val: number) => void;
  shapeFill: boolean;
  onToggleShapeFill: () => void;
  bubbleText: string;
  onChangeBubbleText: (text: string) => void;
  bubbleStyle: BubbleStyle;
  onChangeBubbleStyle: (style: BubbleStyle) => void;
  bubbleScale: number;
  onChangeBubbleScale: (scale: number) => void;
  stampKind: StampKind;
  onChangeStampKind: (kind: StampKind) => void;
  stampScale: number;
  onChangeStampScale: (scale: number) => void;
  background: BackgroundPreset;
  onChangeBackground: (preset: BackgroundPreset) => void;
  backgroundColor: string;
  onChangeBackgroundColor: (hex: string) => void;
  onionSkin: boolean;
  onToggleOnionSkin: () => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  onFlipHorizontal: () => void;
  onCopyFromPrevious: () => void;
  onClearFrame: () => void;
  canCopyPrev: boolean;
}

const BACKDROP_SWATCHES: Record<BackgroundPreset, string> = {
  paper: 'bg-white border border-[#D4D0C5]',
  hills: 'bg-gradient-to-b from-[#9AD0FF] via-[#DFF2FF] to-[#53B75E]',
  night: 'bg-gradient-to-b from-[#141B38] to-[#364178]',
  ocean: 'bg-gradient-to-b from-[#A5E3FF] via-[#E5F6FF] to-[#1962A6]',
  city: 'bg-gradient-to-b from-[#FFD4A3] via-[#F5B89A] to-[#3B3952]',
  halftone: 'bg-gradient-to-b from-[#FFF4D6] to-[#FFD7BA]',
  grid: 'bg-[#FCFCFA] border border-[#2B7FFF]/35',
  solid: 'bg-[#F5EBD6]',
};

export const Inspector: React.FC<InspectorProps> = ({
  projectTitle,
  onChangeTitle,
  activeTool,
  brushSize,
  onChangeBrushSize,
  opacity,
  onChangeOpacity,
  shapeFill,
  onToggleShapeFill,
  bubbleText,
  onChangeBubbleText,
  bubbleStyle,
  onChangeBubbleStyle,
  bubbleScale,
  onChangeBubbleScale,
  stampKind,
  onChangeStampKind,
  stampScale,
  onChangeStampScale,
  background,
  onChangeBackground,
  backgroundColor,
  onChangeBackgroundColor,
  onionSkin,
  onToggleOnionSkin,
  showGrid,
  onToggleGrid,
  onFlipHorizontal,
  onCopyFromPrevious,
  onClearFrame,
  canCopyPrev,
}) => {
  const isShapeTool = activeTool === 'line' || activeTool === 'rect' || activeTool === 'circle';
  const isBubbleTool = activeTool === 'bubble';
  const isStampTool = activeTool === 'stamp';
  const isStrokeTool =
    activeTool === 'pen' ||
    activeTool === 'brush' ||
    activeTool === 'highlighter' ||
    activeTool === 'eraser' ||
    isShapeTool;

  return (
    <aside
      aria-label="Studio properties"
      className="w-[264px] shrink-0 bg-[#FFFFFF] border-l border-[#E2DFD7] flex flex-col overflow-y-auto scrollbar-thin"
    >
      {/* Project Title */}
      <div className="p-4 border-b border-[#EAE7DF]">
        <label
          htmlFor="project-title-input"
          className="block text-xs font-medium text-[#66635B] mb-1.5"
        >
          Project Name
        </label>
        <input
          id="project-title-input"
          type="text"
          value={projectTitle}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder="Untitled Cartoon"
          className="w-full px-2.5 py-1.5 text-sm font-medium bg-[#FAF9F5] border border-[#DFDCD3] rounded-md text-[#181816] focus:outline-none focus:ring-2 focus:ring-[#D94330]/35 focus:border-[#D94330]"
        />
      </div>

      {/* Contextual Tool Controls */}
      <div className="p-4 border-b border-[#EAE7DF] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[#181816]">Tool Options</h2>
          <span className="text-xs text-[#66635B] capitalize">{activeTool}</span>
        </div>

        {isStrokeTool && (
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-[#66635B]">Size</span>
                <span className="font-mono tabular-nums text-[#181816]">{brushSize}px</span>
              </div>
              <input
                type="range"
                min={2}
                max={36}
                step={1}
                value={brushSize}
                onChange={(e) => onChangeBrushSize(Number(e.target.value))}
                className="w-full accent-[#D94330] cursor-pointer"
              />
            </div>

            {activeTool !== 'eraser' && (
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[#66635B]">Opacity</span>
                  <span className="font-mono tabular-nums text-[#181816]">
                    {Math.round(opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={opacity}
                  onChange={(e) => onChangeOpacity(Number(e.target.value))}
                  className="w-full accent-[#D94330] cursor-pointer"
                />
              </div>
            )}

            {(activeTool === 'rect' || activeTool === 'circle') && (
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-[#66635B]">Fill Shape</span>
                <button
                  type="button"
                  onClick={onToggleShapeFill}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    shapeFill
                      ? 'bg-[#181816] text-white'
                      : 'bg-[#F2F0EA] text-[#4A4842] hover:bg-[#E7E4DC]'
                  }`}
                >
                  {shapeFill ? 'Filled' : 'Outline'}
                </button>
              </div>
            )}
          </div>
        )}

        {activeTool === 'fill' && (
          <p className="text-xs text-[#66635B] leading-relaxed">
            Click inside any closed ink outline on the canvas to flood-fill it with the selected color.
          </p>
        )}

        {isBubbleTool && (
          <div className="space-y-3">
            <div>
              <label
                htmlFor="bubble-text-input"
                className="block text-xs text-[#66635B] mb-1.5"
              >
                Dialogue Text
              </label>
              <input
                id="bubble-text-input"
                type="text"
                value={bubbleText}
                onChange={(e) => onChangeBubbleText(e.target.value)}
                placeholder="Type dialogue..."
                maxLength={48}
                className="w-full px-2.5 py-1.5 text-sm bg-[#FAF9F5] border border-[#DFDCD3] rounded-md text-[#181816] focus:outline-none focus:ring-2 focus:ring-[#D94330]/35 focus:border-[#D94330]"
              />
            </div>

            <div>
              <span className="block text-xs text-[#66635B] mb-1.5">Bubble Style</span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#F2F0EA] rounded-md">
                {(['speech', 'thought', 'shout'] as BubbleStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => onChangeBubbleStyle(style)}
                    className={`py-1.5 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap ${
                      bubbleStyle === style
                        ? 'bg-white text-[#181816] shadow-sm'
                        : 'text-[#66635B] hover:text-[#181816]'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-[#66635B]">Scale</span>
                <span className="font-mono tabular-nums text-[#181816]">
                  {Math.round(bubbleScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.6}
                step={0.05}
                value={bubbleScale}
                onChange={(e) => onChangeBubbleScale(Number(e.target.value))}
                className="w-full accent-[#D94330] cursor-pointer"
              />
            </div>
            <p className="text-[11px] text-[#66635B]">
              Click anywhere on the canvas to place the bubble.
            </p>
          </div>
        )}

        {isStampTool && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5">
              {STAMP_OPTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeStampKind(item.id)}
                  className={`px-2 py-1.5 text-xs font-medium rounded-md text-left truncate transition-colors border ${
                    stampKind === item.id
                      ? 'bg-[#181816] text-white border-[#181816]'
                      : 'bg-[#FAF9F5] text-[#4A4842] border-[#E2DFD7] hover:bg-[#F0EDE5]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-[#66635B]">Stamp Scale</span>
                <span className="font-mono tabular-nums text-[#181816]">
                  {Math.round(stampScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.4}
                max={1.8}
                step={0.05}
                value={stampScale}
                onChange={(e) => onChangeStampScale(Number(e.target.value))}
                className="w-full accent-[#D94330] cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>

      {/* Stage Backdrop Selector */}
      <div className="p-4 border-b border-[#EAE7DF] space-y-3">
        <h2 className="text-xs font-semibold text-[#181816]">Scene Backdrop</h2>
        <div className="grid grid-cols-2 gap-1.5">
          {BACKGROUND_OPTIONS.map((opt) => {
            const active = background === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeBackground(opt.id)}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-xs font-medium transition-colors border text-left ${
                  active
                    ? 'border-[#D94330] bg-[#FDF1EE] text-[#181816]'
                    : 'border-[#E2DFD7] bg-[#FAF9F5] text-[#4A4842] hover:bg-[#F0EDE5]'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-sm shrink-0 ${BACKDROP_SWATCHES[opt.id]}`}
                  style={opt.id === 'solid' ? {backgroundColor} : undefined}
                />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>

        {background === 'solid' && (
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-[#66635B]">Backdrop Color</span>
            <input
              type="color"
              aria-label="Solid backdrop color"
              value={backgroundColor}
              onChange={(e) => onChangeBackgroundColor(e.target.value)}
              className="w-10 h-6 rounded border border-[#D4D0C5] cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* Lightbox Guides */}
      <div className="p-4 border-b border-[#EAE7DF] space-y-2">
        <h2 className="text-xs font-semibold text-[#181816] mb-2">Guides</h2>
        <button
          type="button"
          onClick={onToggleOnionSkin}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium border transition-colors ${
            onionSkin
              ? 'border-[#2B7FFF]/40 bg-[#EDF4FF] text-[#181816]'
              : 'border-[#E2DFD7] bg-[#FAF9F5] text-[#4A4842] hover:bg-[#F0EDE5]'
          }`}
        >
          <span className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5" />
            Onion Skin
          </span>
          <span className="font-mono text-[11px]">{onionSkin ? 'On' : 'Off'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleGrid}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium border transition-colors ${
            showGrid
              ? 'border-[#181816]/30 bg-[#EFECE5] text-[#181816]'
              : 'border-[#E2DFD7] bg-[#FAF9F5] text-[#4A4842] hover:bg-[#F0EDE5]'
          }`}
        >
          <span className="flex items-center gap-2">
            <Grid3X3 className="w-3.5 h-3.5" />
            Safe Grid
          </span>
          <span className="font-mono text-[11px]">{showGrid ? 'On' : 'Off'}</span>
        </button>
      </div>

      {/* Quick Frame Actions */}
      <div className="p-4 space-y-1.5">
        <h2 className="text-xs font-semibold text-[#181816] mb-2">Frame Actions</h2>
        <button
          type="button"
          onClick={onFlipHorizontal}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-[#4A4842] hover:bg-[#F2F0EA] transition-colors"
        >
          <FlipHorizontal className="w-3.5 h-3.5" />
          Flip Horizontal
        </button>
        <button
          type="button"
          disabled={!canCopyPrev}
          onClick={onCopyFromPrevious}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-[#4A4842] hover:bg-[#F2F0EA] disabled:opacity-35 disabled:pointer-events-none transition-colors"
        >
          <Copy className="w-3.5 h-3.5" />
          Copy Previous Frame
        </button>
        <button
          type="button"
          onClick={onClearFrame}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-[#8B2E22] hover:bg-[#FCECE9] transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Frame
        </button>
      </div>
    </aside>
  );
};
