import React, {useEffect, useMemo, useRef, useState} from 'react';
import {X} from 'lucide-react';
import type {CartoonProject} from '../types/studio';
import {drawBackground} from '../utils/backgrounds';
import {CARTOON_TEMPLATES} from '../utils/templates';
import type {CartoonTemplateSpec} from '../utils/templates';

interface TemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUseTemplate: (project: CartoonProject) => void;
}

const TemplateCard: React.FC<{
  spec: CartoonTemplateSpec;
  onPick: (project: CartoonProject) => void;
}> = ({spec, onPick}) => {
  const previewProject = useMemo(() => spec.buildProject(), [spec]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 320;
    const h = 180;
    const imgs: HTMLImageElement[] = [];
    let cancelled = false;
    let frameIdx = 0;

    const drawFrame = (idx: number) => {
      if (cancelled) return;
      drawBackground(ctx, previewProject.background, w, h, previewProject.backgroundColor);
      const img = imgs[idx];
      if (img && img.complete) {
        ctx.drawImage(img, 0, 0, w, h);
      }
    };

    const heroIdx = Math.min(3, previewProject.frames.length - 1);

    previewProject.frames.forEach((f, idx) => {
      const img = new Image();
      img.onload = () => {
        if (!hovering && idx === heroIdx) {
          drawFrame(heroIdx);
        }
      };
      img.src = f.dataUrl;
      imgs.push(img);
    });

    if (!hovering || spec.id === 'blank-sheet') {
      drawFrame(heroIdx);
      return () => {
        cancelled = true;
      };
    }

    const timer = window.setInterval(() => {
      frameIdx = (frameIdx + 1) % imgs.length;
      drawFrame(frameIdx);
    }, 1000 / Math.max(4, spec.fps));

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [hovering, previewProject, spec.fps, spec.id]);

  return (
    <button
      type="button"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
      onClick={() => onPick(spec.buildProject())}
      className="group text-left bg-white border border-[#E2DFD7] hover:border-[#D94330] rounded-lg overflow-hidden transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94330]"
    >
      <div className="w-full aspect-video bg-[#FAF9F5] border-b border-[#EFECE5] overflow-hidden">
        <canvas ref={canvasRef} width={320} height={180} className="w-full h-full block" />
      </div>
      <div className="p-4">
        <h3 className="font-display text-base font-semibold text-[#181816] group-hover:text-[#D94330] transition-colors">
          {spec.title}
        </h3>
        <p className="text-xs text-[#66635B] mt-1">{spec.subtitle}</p>
        <div className="mt-2.5 flex items-center gap-2 text-xs text-[#8A867C] font-mono tabular-nums">
          <span>{spec.frameCount} frames</span>
          <span aria-hidden="true">·</span>
          <span>{spec.fps} fps</span>
        </div>
      </div>
    </button>
  );
};

export const TemplatesModal: React.FC<TemplatesModalProps> = ({
  isOpen,
  onClose,
  onUseTemplate,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181816]/45 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="templates-modal-title"
    >
      <div
        className="w-full max-w-[780px] bg-[#FAF9F5] rounded-xl border border-[#DFDCD3] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-white border-b border-[#E2DFD7] flex items-center justify-between">
          <div>
            <h2
              id="templates-modal-title"
              className="font-display text-xl font-bold text-[#181816]"
            >
              Starter Cartoons
            </h2>
            <p className="text-xs text-[#66635B] mt-0.5">
              Hover any card to preview the animation, or click to open an editable copy.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close templates"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#66635B] hover:bg-[#F2F0EA] hover:text-[#181816]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-y-auto scrollbar-thin">
          {CARTOON_TEMPLATES.map((spec) => (
            <TemplateCard
              key={spec.id}
              spec={spec}
              onPick={(project) => {
                onUseTemplate(project);
                onClose();
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
