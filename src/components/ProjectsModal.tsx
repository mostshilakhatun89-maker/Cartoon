import React, {useRef, useState} from 'react';
import {Copy, FolderOpen, Plus, Trash2, Upload, X} from 'lucide-react';
import type {CartoonProject} from '../types/studio';
import {parseProjectJSON} from '../utils/export';

interface ProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: CartoonProject[];
  activeProjectId: string;
  onOpenProject: (id: string) => void;
  onNewBlank: () => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onImportProject: (project: CartoonProject) => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  isOpen,
  onClose,
  projects,
  activeProjectId,
  onOpenProject,
  onNewBlank,
  onDuplicateProject,
  onDeleteProject,
  onImportProject,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = parseProjectJSON(text);
      onImportProject(parsed);
      onClose();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Could not load project file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181816]/45 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="projects-modal-title"
    >
      <div
        className="w-full max-w-[660px] bg-[#FAF9F5] rounded-xl border border-[#DFDCD3] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-white border-b border-[#E2DFD7] flex items-center justify-between gap-4">
          <div>
            <h2
              id="projects-modal-title"
              className="font-display text-xl font-bold text-[#181816]"
            >
              Saved Projects
            </h2>
            <p className="text-xs text-[#66635B] mt-0.5">
              Stored locally in your browser automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close projects"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#66635B] hover:bg-[#F2F0EA] hover:text-[#181816]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3.5 bg-[#FFFFFF] border-b border-[#EFECE5] flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onNewBlank();
              onClose();
            }}
            className="px-3.5 py-2 rounded-md bg-[#D94330] hover:bg-[#BE3726] text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New Blank Cartoon
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-3.5 py-2 rounded-md border border-[#DFDCD3] bg-[#FAF9F5] hover:bg-[#EFECE5] text-[#181816] text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {importError && (
          <div className="mx-6 mt-4 px-3 py-2 rounded-md bg-[#FCECE9] border border-[#EABAB2] text-xs text-[#8B2E22]">
            {importError}
          </div>
        )}

        <div className="p-6 space-y-2.5 overflow-y-auto scrollbar-thin">
          {projects.map((p) => {
            const isCurrent = p.id === activeProjectId;
            return (
              <div
                key={p.id}
                className={`p-3.5 rounded-lg border bg-white flex items-center justify-between gap-4 transition-colors ${
                  isCurrent ? 'border-[#D94330]' : 'border-[#E2DFD7]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-semibold text-[#181816] truncate">
                      {p.title}
                    </span>
                    {isCurrent && (
                      <span className="text-[11px] text-[#D94330] font-medium shrink-0">
                        Open
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[#66635B] font-mono tabular-nums">
                    <span>{p.frames.length} frames</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.fps} fps</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans">
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenProject(p.id);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-md bg-[#181816] text-white text-xs font-medium flex items-center gap-1.5 hover:bg-[#32322E] whitespace-nowrap"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Open
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDuplicateProject(p.id)}
                    title="Duplicate project"
                    aria-label="Duplicate project"
                    className="w-8 h-8 rounded-md flex items-center justify-center text-[#4A4842] hover:bg-[#F2F0EA]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={projects.length <= 1}
                    onClick={() => onDeleteProject(p.id)}
                    title="Delete project"
                    aria-label="Delete project"
                    className="w-8 h-8 rounded-md flex items-center justify-center text-[#8B2E22] hover:bg-[#FCECE9] disabled:opacity-30 disabled:pointer-events-none"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
