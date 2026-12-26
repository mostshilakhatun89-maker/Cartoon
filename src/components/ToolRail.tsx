import React from 'react';
import {
  Brush,
  Circle,
  Eraser,
  Highlighter,
  MessageCircle,
  Minus,
  PaintBucket,
  PenTool,
  Redo2,
  Smile,
  Square,
  Trash2,
  Undo2,
} from 'lucide-react';
import {CARTOON_PALETTE} from '../types/studio';
import type {Tool} from '../types/studio';

interface ToolRailProps {
  activeTool: Tool;
  onSelectTool: (tool: Tool) => void;
  color: string;
  onChangeColor: (hex: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClearFrame: () => void;
}

const TOOL_ITEMS: {id: Tool; label: string; shortcut: string; Icon: React.ElementType}[] = [
  {id: 'pen', label: 'Ink Pen', shortcut: 'P', Icon: PenTool},
  {id: 'brush', label: 'Brush', shortcut: 'B', Icon: Brush},
  {id: 'highlighter', label: 'Marker', shortcut: 'M', Icon: Highlighter},
  {id: 'eraser', label: 'Eraser', shortcut: 'E', Icon: Eraser},
  {id: 'fill', label: 'Fill Bucket', shortcut: 'G', Icon: PaintBucket},
  {id: 'line', label: 'Line', shortcut: 'L', Icon: Minus},
  {id: 'rect', label: 'Rectangle', shortcut: 'R', Icon: Square},
  {id: 'circle', label: 'Circle', shortcut: 'C', Icon: Circle},
  {id: 'bubble', label: 'Speech Bubble', shortcut: 'T', Icon: MessageCircle},
  {id: 'stamp', label: 'Stamps', shortcut: 'S', Icon: Smile},
];

export const ToolRail: React.FC<ToolRailProps> = ({
  activeTool,
  onSelectTool,
  color,
  onChangeColor,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClearFrame,
}) => {
  return (
    <aside
      aria-label="Drawing tools"
      className="w-[68px] shrink-0 bg-[#FFFFFF] border-r border-[#E2DFD7] flex flex-col items-center py-3 gap-1 overflow-y-auto scrollbar-thin"
    >
      {/* Primary drawing tools */}
      <div className="flex flex-col items-center gap-1">
        {TOOL_ITEMS.map(({id, label, shortcut, Icon}) => {
          const isActive = activeTool === id;
          return (
            <button
              key={id}
              type="button"
              title={`${label} (${shortcut})`}
              aria-label={label}
              aria-pressed={isActive}
              onClick={() => onSelectTool(id)}
              className={`w-11 h-11 rounded-lg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94330] ${
                isActive
                  ? 'bg-[#D94330] text-white'
                  : 'text-[#4A4842] hover:bg-[#F2F0EA] hover:text-[#181816]'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.2 : 1.85} />
            </button>
          );
        })}
      </div>

      <div className="w-8 h-px bg-[#E2DFD7] my-2" />

      {/* Color swatches */}
      <div className="grid grid-cols-2 gap-1.5 px-1">
        {CARTOON_PALETTE.map((swatch) => {
          const selected = color.toLowerCase() === swatch.hex.toLowerCase();
          return (
            <button
              key={swatch.hex}
              type="button"
              title={swatch.name}
              aria-label={swatch.name}
              onClick={() => onChangeColor(swatch.hex)}
              className={`w-5 h-5 rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94330] ${
                selected ? 'ring-2 ring-offset-1 ring-[#181816]' : 'ring-1 ring-black/15'
              }`}
              style={{backgroundColor: swatch.hex}}
            />
          );
        })}
      </div>

      {/* Custom color picker */}
      <label
        title="Custom color"
        className="mt-1.5 w-10 h-6 rounded border border-[#D4D0C5] overflow-hidden cursor-pointer flex items-center justify-center hover:border-[#181816] transition-colors"
        style={{backgroundColor: color}}
      >
        <input
          type="color"
          aria-label="Pick custom color"
          value={color}
          onChange={(e) => onChangeColor(e.target.value)}
          className="opacity-0 w-full h-full cursor-pointer"
        />
      </label>

      <div className="w-8 h-px bg-[#E2DFD7] my-2 mt-auto" />

      {/* History & Clear */}
      <div className="flex flex-col items-center gap-1">
        <button
          type="button"
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          disabled={!canUndo}
          onClick={onUndo}
          className="w-10 h-9 rounded-lg flex items-center justify-center text-[#4A4842] hover:bg-[#F2F0EA] disabled:opacity-30 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94330]"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
          disabled={!canRedo}
          onClick={onRedo}
          className="w-10 h-9 rounded-lg flex items-center justify-center text-[#4A4842] hover:bg-[#F2F0EA] disabled:opacity-30 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94330]"
        >
          <Redo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          title="Clear active frame"
          aria-label="Clear active frame"
          onClick={onClearFrame}
          className="w-10 h-9 rounded-lg flex items-center justify-center text-[#8B2E22] hover:bg-[#FCECE9] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94330]"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
