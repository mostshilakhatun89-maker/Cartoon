/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Download} from 'lucide-react';
import {CANVAS_HEIGHT, CANVAS_WIDTH} from './types/studio';
import type {
  BackgroundPreset,
  BubbleStyle,
  CartoonProject,
  ComicLayout,
  StampKind,
  Tool,
  WorkspaceView,
} from './types/studio';
import {CanvasStage} from './components/CanvasStage';
import {ComicView} from './components/ComicView';
import {ExportModal} from './components/ExportModal';
import {Inspector} from './components/Inspector';
import {ProjectsModal} from './components/ProjectsModal';
import {TemplatesModal} from './components/TemplatesModal';
import {Timeline} from './components/Timeline';
import {ToolRail} from './components/ToolRail';
import {
  loadActiveProjectId,
  loadSavedProjects,
  saveActiveProjectId,
  saveProjects,
} from './utils/storage';
import {
  CARTOON_TEMPLATES,
  createEmptyFrameDataUrl,
  createId,
} from './utils/templates';

const TOOL_SHORTCUTS: Record<string, Tool> = {
  p: 'pen',
  b: 'brush',
  m: 'highlighter',
  e: 'eraser',
  g: 'fill',
  l: 'line',
  r: 'rect',
  c: 'circle',
  t: 'bubble',
  s: 'stamp',
};

function getInitialState(): {projects: CartoonProject[]; activeId: string} {
  const saved = loadSavedProjects();
  if (saved.length > 0) {
    const activeId = loadActiveProjectId();
    const matched = saved.find((p) => p.id === activeId);
    return {projects: saved, activeId: matched ? matched.id : saved[0].id};
  }
  const starter = CARTOON_TEMPLATES[0].buildProject();
  return {projects: [starter], activeId: starter.id};
}

export default function App() {
  const [initial] = useState(getInitialState);
  const [projects, setProjects] = useState<CartoonProject[]>(initial.projects);
  const [activeProjectId, setActiveProjectId] = useState<string>(initial.activeId);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const [view, setView] = useState<WorkspaceView>('studio');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  // Drawing tool state
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState<string>('#181816');
  const [brushSize, setBrushSize] = useState<number>(6);
  const [opacity, setOpacity] = useState<number>(1);
  const [shapeFill, setShapeFill] = useState<boolean>(false);
  const [bubbleText, setBubbleText] = useState<string>('Hello!');
  const [bubbleStyle, setBubbleStyle] = useState<BubbleStyle>('speech');
  const [bubbleScale, setBubbleScale] = useState<number>(1);
  const [stampKind, setStampKind] = useState<StampKind>('eyes-happy');
  const [stampScale, setStampScale] = useState<number>(1);

  // Stage & playback state
  const [onionSkin, setOnionSkin] = useState<boolean>(true);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);
  const [reloadToken, setReloadToken] = useState<number>(0);

  // Undo/Redo stacks keyed by frame ID
  const undoMapRef = useRef<Map<string, string[]>>(new Map());
  const redoMapRef = useRef<Map<string, string[]>>(new Map());
  const [, bumpHistory] = useState(0);

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0];
  const safeIndex = Math.min(activeIndex, activeProject.frames.length - 1);
  const activeFrame = activeProject.frames[safeIndex];

  // Auto-save projects to localStorage (debounced)
  useEffect(() => {
    const t = window.setTimeout(() => {
      saveProjects(projects);
      saveActiveProjectId(activeProjectId);
    }, 350);
    return () => window.clearTimeout(t);
  }, [projects, activeProjectId]);

  // Playback loop timer
  useEffect(() => {
    if (!isPlaying) return;
    const ms = Math.max(40, Math.round(1000 / activeProject.fps));
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        if (prev + 1 < activeProject.frames.length) return prev + 1;
        if (loop) return 0;
        setIsPlaying(false);
        return prev;
      });
    }, ms);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeProject.fps, activeProject.frames.length, loop]);

  const updateActiveProject = useCallback(
    (updater: (proj: CartoonProject) => CartoonProject) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === activeProjectId ? {...updater(p), updatedAt: Date.now()} : p
        )
      );
    },
    [activeProjectId]
  );

  const pushUndo = useCallback((frameId: string, prevDataUrl: string) => {
    const stack = undoMapRef.current.get(frameId) ?? [];
    stack.push(prevDataUrl);
    if (stack.length > 25) stack.shift();
    undoMapRef.current.set(frameId, stack);
    redoMapRef.current.set(frameId, []);
    bumpHistory((n) => n + 1);
  }, []);

  const handleCommitFrame = useCallback(
    (frameIdx: number, dataUrl: string) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== activeProjectId) return p;
          const target = p.frames[frameIdx];
          if (!target) return p;
          if (target.dataUrl !== dataUrl) {
            pushUndo(target.id, target.dataUrl);
          }
          const nextFrames = p.frames.map((f, idx) =>
            idx === frameIdx ? {...f, dataUrl} : f
          );
          return {...p, frames: nextFrames, updatedAt: Date.now()};
        })
      );
    },
    [activeProjectId, pushUndo]
  );

  const handleUndo = useCallback(() => {
    const frame = activeProject.frames[safeIndex];
    if (!frame) return;
    const uStack = undoMapRef.current.get(frame.id) ?? [];
    if (uStack.length === 0) return;
    const prevUrl = uStack.pop()!;
    const rStack = redoMapRef.current.get(frame.id) ?? [];
    rStack.push(frame.dataUrl);
    undoMapRef.current.set(frame.id, uStack);
    redoMapRef.current.set(frame.id, rStack);

    updateActiveProject((p) => ({
      ...p,
      frames: p.frames.map((f) => (f.id === frame.id ? {...f, dataUrl: prevUrl} : f)),
    }));
    setReloadToken((n) => n + 1);
    bumpHistory((n) => n + 1);
  }, [activeProject.frames, safeIndex, updateActiveProject]);

  const handleRedo = useCallback(() => {
    const frame = activeProject.frames[safeIndex];
    if (!frame) return;
    const rStack = redoMapRef.current.get(frame.id) ?? [];
    if (rStack.length === 0) return;
    const nextUrl = rStack.pop()!;
    const uStack = undoMapRef.current.get(frame.id) ?? [];
    uStack.push(frame.dataUrl);
    undoMapRef.current.set(frame.id, uStack);
    redoMapRef.current.set(frame.id, rStack);

    updateActiveProject((p) => ({
      ...p,
      frames: p.frames.map((f) => (f.id === frame.id ? {...f, dataUrl: nextUrl} : f)),
    }));
    setReloadToken((n) => n + 1);
    bumpHistory((n) => n + 1);
  }, [activeProject.frames, safeIndex, updateActiveProject]);

  const handleClearFrame = useCallback(() => {
    const emptyUrl = createEmptyFrameDataUrl();
    handleCommitFrame(safeIndex, emptyUrl);
    setReloadToken((n) => n + 1);
  }, [safeIndex, handleCommitFrame]);

  const handleFlipHorizontal = useCallback(() => {
    const frame = activeProject.frames[safeIndex];
    if (!frame?.dataUrl) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = CANVAS_WIDTH;
      c.height = CANVAS_HEIGHT;
      const ctx = c.getContext('2d')!;
      ctx.translate(CANVAS_WIDTH, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      handleCommitFrame(safeIndex, c.toDataURL('image/png'));
      setReloadToken((n) => n + 1);
    };
    img.src = frame.dataUrl;
  }, [activeProject.frames, safeIndex, handleCommitFrame]);

  const handleCopyFromPrevious = useCallback(() => {
    if (safeIndex === 0) return;
    const prev = activeProject.frames[safeIndex - 1];
    if (!prev) return;
    handleCommitFrame(safeIndex, prev.dataUrl);
    setReloadToken((n) => n + 1);
  }, [activeProject.frames, safeIndex, handleCommitFrame]);

  const handleAddFrame = useCallback(() => {
    setIsPlaying(false);
    const newFrame = {
      id: createId('frm'),
      dataUrl: createEmptyFrameDataUrl(),
      caption: '',
    };
    updateActiveProject((p) => {
      const next = [...p.frames];
      next.splice(safeIndex + 1, 0, newFrame);
      return {...p, frames: next};
    });
    setActiveIndex(safeIndex + 1);
  }, [safeIndex, updateActiveProject]);

  const handleDuplicateFrame = useCallback(
    (idx: number) => {
      setIsPlaying(false);
      const src = activeProject.frames[idx];
      if (!src) return;
      const dup = {
        id: createId('frm'),
        dataUrl: src.dataUrl,
        caption: src.caption,
      };
      updateActiveProject((p) => {
        const next = [...p.frames];
        next.splice(idx + 1, 0, dup);
        return {...p, frames: next};
      });
      setActiveIndex(idx + 1);
    },
    [activeProject.frames, updateActiveProject]
  );

  const handleDeleteFrame = useCallback(
    (idx: number) => {
      if (activeProject.frames.length <= 1) return;
      setIsPlaying(false);
      updateActiveProject((p) => ({
        ...p,
        frames: p.frames.filter((_, i) => i !== idx),
      }));
      setActiveIndex((prev) => Math.max(0, Math.min(prev, activeProject.frames.length - 2)));
    },
    [activeProject.frames.length, updateActiveProject]
  );

  const handleMoveFrame = useCallback(
    (idx: number, dir: -1 | 1) => {
      const target = idx + dir;
      if (target < 0 || target >= activeProject.frames.length) return;
      updateActiveProject((p) => {
        const next = [...p.frames];
        const [moved] = next.splice(idx, 1);
        next.splice(target, 0, moved);
        return {...p, frames: next};
      });
      setActiveIndex(target);
    },
    [activeProject.frames.length, updateActiveProject]
  );

  const handleLoadProjectObject = useCallback((proj: CartoonProject) => {
    setIsPlaying(false);
    setProjects((prev) => [proj, ...prev]);
    setActiveProjectId(proj.id);
    setActiveIndex(0);
    setView('studio');
    setReloadToken((n) => n + 1);
  }, []);

  const handleDuplicateProject = useCallback(
    (id: string) => {
      const src = projects.find((p) => p.id === id);
      if (!src) return;
      const copy: CartoonProject = {
        ...src,
        id: createId('proj'),
        title: `${src.title} Copy`,
        frames: src.frames.map((f) => ({...f, id: createId('frm')})),
        updatedAt: Date.now(),
      };
      setProjects((prev) => [copy, ...prev]);
    },
    [projects]
  );

  const handleDeleteProject = useCallback(
    (id: string) => {
      if (projects.length <= 1) return;
      const remaining = projects.filter((p) => p.id !== id);
      setProjects(remaining);
      if (activeProjectId === id) {
        setActiveProjectId(remaining[0].id);
        setActiveIndex(0);
      }
    },
    [projects, activeProjectId]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (templatesOpen || projectsOpen || exportOpen) {
        if (e.key === 'Escape') {
          setTemplatesOpen(false);
          setProjectsOpen(false);
          setExportOpen(false);
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setActiveIndex((prev) => (prev - 1 + activeProject.frames.length) % activeProject.frames.length);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setActiveIndex((prev) => (prev + 1) % activeProject.frames.length);
        return;
      }
      const mapped = TOOL_SHORTCUTS[e.key.toLowerCase()];
      if (mapped && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setTool(mapped);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    templatesOpen,
    projectsOpen,
    exportOpen,
    handleUndo,
    handleRedo,
    activeProject.frames.length,
  ]);

  const canUndo = (undoMapRef.current.get(activeFrame?.id ?? '')?.length ?? 0) > 0;
  const canRedo = (redoMapRef.current.get(activeFrame?.id ?? '')?.length ?? 0) > 0;

  return (
    <div className="h-full flex flex-col bg-[#F6F5F1] text-[#181816] overflow-hidden">
      {/* Top Bar Contract: 3 clean single-line zones */}
      <header className="h-14 shrink-0 px-5 bg-[#FFFFFF] border-b border-[#E2DFD7] flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark only */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setView('studio');
          }}
          className="font-display text-xl font-bold tracking-tight text-[#181816] whitespace-nowrap shrink-0"
        >
          Celbox
        </a>

        {/* Zone 2: 4 clean single-line nav links */}
        <nav className="flex items-center gap-6 text-sm font-medium text-[#66635B]">
          <button
            type="button"
            onClick={() => setView('studio')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
              view === 'studio'
                ? 'text-[#181816] border-[#D94330]'
                : 'border-transparent hover:text-[#181816]'
            }`}
          >
            Studio
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setView('comic');
            }}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
              view === 'comic'
                ? 'text-[#181816] border-[#D94330]'
                : 'border-transparent hover:text-[#181816]'
            }`}
          >
            Comic Strip
          </button>
          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="py-1 border-b-2 border-transparent hover:text-[#181816] transition-colors whitespace-nowrap shrink-0"
          >
            Templates
          </button>
          <button
            type="button"
            onClick={() => setProjectsOpen(true)}
            className="py-1 border-b-2 border-transparent hover:text-[#181816] transition-colors whitespace-nowrap shrink-0"
          >
            Projects
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setExportOpen(true);
            }}
            className="px-4 py-2 rounded-md bg-[#D94330] hover:bg-[#BE3726] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      {view === 'studio' ? (
        <>
          <div className="flex-1 flex min-h-0 overflow-hidden">
            <ToolRail
              activeTool={tool}
              onSelectTool={setTool}
              color={color}
              onChangeColor={setColor}
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onClearFrame={handleClearFrame}
            />

            <main className="flex-1 studio-desk-bg min-w-0 flex items-center justify-center overflow-hidden">
              <CanvasStage
                frames={activeProject.frames}
                activeIndex={safeIndex}
                background={activeProject.background}
                backgroundColor={activeProject.backgroundColor}
                tool={tool}
                color={color}
                brushSize={brushSize}
                opacity={opacity}
                shapeFill={shapeFill}
                bubbleText={bubbleText}
                bubbleStyle={bubbleStyle}
                bubbleScale={bubbleScale}
                stampKind={stampKind}
                stampScale={stampScale}
                onionSkin={onionSkin}
                showGrid={showGrid}
                isPlaying={isPlaying}
                onCommitFrame={handleCommitFrame}
                reloadToken={reloadToken}
              />
            </main>

            <div className="hidden lg:flex shrink-0">
              <Inspector
                projectTitle={activeProject.title}
                onChangeTitle={(title) => updateActiveProject((p) => ({...p, title}))}
                activeTool={tool}
                brushSize={brushSize}
                onChangeBrushSize={setBrushSize}
                opacity={opacity}
                onChangeOpacity={setOpacity}
                shapeFill={shapeFill}
                onToggleShapeFill={() => setShapeFill((v) => !v)}
                bubbleText={bubbleText}
                onChangeBubbleText={setBubbleText}
                bubbleStyle={bubbleStyle}
                onChangeBubbleStyle={setBubbleStyle}
                bubbleScale={bubbleScale}
                onChangeBubbleScale={setBubbleScale}
                stampKind={stampKind}
                onChangeStampKind={setStampKind}
                stampScale={stampScale}
                onChangeStampScale={setStampScale}
                background={activeProject.background}
                onChangeBackground={(bg: BackgroundPreset) =>
                  updateActiveProject((p) => ({...p, background: bg}))
                }
                backgroundColor={activeProject.backgroundColor}
                onChangeBackgroundColor={(hex: string) =>
                  updateActiveProject((p) => ({...p, backgroundColor: hex}))
                }
                onionSkin={onionSkin}
                onToggleOnionSkin={() => setOnionSkin((v) => !v)}
                showGrid={showGrid}
                onToggleGrid={() => setShowGrid((v) => !v)}
                onFlipHorizontal={handleFlipHorizontal}
                onCopyFromPrevious={handleCopyFromPrevious}
                onClearFrame={handleClearFrame}
                canCopyPrev={safeIndex > 0}
              />
            </div>
          </div>

          <Timeline
            frames={activeProject.frames}
            activeIndex={safeIndex}
            background={activeProject.background}
            backgroundColor={activeProject.backgroundColor}
            fps={activeProject.fps}
            isPlaying={isPlaying}
            loop={loop}
            onionSkin={onionSkin}
            onSelectFrame={(idx) => {
              setIsPlaying(false);
              setActiveIndex(idx);
            }}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onPrevFrame={() => {
              setIsPlaying(false);
              setActiveIndex(
                (prev) => (prev - 1 + activeProject.frames.length) % activeProject.frames.length
              );
            }}
            onNextFrame={() => {
              setIsPlaying(false);
              setActiveIndex((prev) => (prev + 1) % activeProject.frames.length);
            }}
            onToggleLoop={() => setLoop((v) => !v)}
            onChangeFps={(fps) => updateActiveProject((p) => ({...p, fps}))}
            onToggleOnionSkin={() => setOnionSkin((v) => !v)}
            onAddFrame={handleAddFrame}
            onDuplicateFrame={handleDuplicateFrame}
            onDeleteFrame={handleDeleteFrame}
            onMoveFrame={handleMoveFrame}
          />
        </>
      ) : (
        <ComicView
          project={activeProject}
          onUpdateComicMeta={(comicTitle: string, comicLayout: ComicLayout) =>
            updateActiveProject((p) => ({...p, comicTitle, comicLayout}))
          }
          onUpdateFrameCaption={(fIdx, caption) =>
            updateActiveProject((p) => ({
              ...p,
              frames: p.frames.map((f, i) => (i === fIdx ? {...f, caption} : f)),
            }))
          }
        />
      )}

      {/* Modals */}
      <TemplatesModal
        isOpen={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onUseTemplate={handleLoadProjectObject}
      />

      <ProjectsModal
        isOpen={projectsOpen}
        onClose={() => setProjectsOpen(false)}
        projects={projects}
        activeProjectId={activeProjectId}
        onOpenProject={(id) => {
          setIsPlaying(false);
          setActiveProjectId(id);
          setActiveIndex(0);
          setView('studio');
          setReloadToken((n) => n + 1);
        }}
        onNewBlank={() => handleLoadProjectObject(CARTOON_TEMPLATES[3].buildProject())}
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleDeleteProject}
        onImportProject={handleLoadProjectObject}
      />

      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        project={activeProject}
        activeIndex={safeIndex}
      />
    </div>
  );
}
