import React, { useEffect, useRef } from 'react';
import type { SavedProjectMeta } from '../types/editor';
import { FolderOpen, Plus, Trash2, X } from 'lucide-react';

interface ProjectsDialogProps {
  open: boolean;
  projects: SavedProjectMeta[];
  currentProjectId: string;
  onClose: () => void;
  onOpenProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onNewProject: (width: number, height: number, name: string) => void;
}

const CANVAS_TEMPLATES = [
  { name: 'Landscape (1280×800)', width: 1280, height: 800 },
  { name: 'Square Post (1080×1080)', width: 1080, height: 1080 },
  { name: 'Full HD (1920×1080)', width: 1920, height: 1080 },
  { name: 'Story / Reel (1080×1920)', width: 1080, height: 1920 },
];

export const ProjectsDialog: React.FC<ProjectsDialogProps> = ({
  open,
  projects,
  currentProjectId,
  onClose,
  onOpenProject,
  onDeleteProject,
  onNewProject,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="studio-dialog studio-dialog-wide"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-header">
        <h2>Projects (IndexedDB)</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>
      </div>

      <div className="dialog-body">
        <div className="section-header">
          <span className="section-title">New Canvas</span>
        </div>
        <div className="template-grid">
          {CANVAS_TEMPLATES.map((t) => (
            <button
              key={t.name}
              type="button"
              className="template-card"
              onClick={() => {
                onNewProject(t.width, t.height, 'Untitled Design');
                onClose();
              }}
            >
              <Plus size={14} />
              <span>{t.name}</span>
            </button>
          ))}
        </div>

        <hr className="panel-divider" />

        <div className="section-header">
          <span className="section-title">Saved Projects ({projects.length})</span>
        </div>

        {projects.length === 0 ? (
          <p className="panel-empty">
            No saved projects yet. Click Save in the top bar to store your work locally in IndexedDB.
          </p>
        ) : (
          <div className="projects-grid">
            {projects.map((p) => (
              <div
                key={p.id}
                className={`project-card ${p.id === currentProjectId ? 'is-current' : ''}`}
              >
                <div className="project-thumb">
                  <img src={p.thumbnail} alt={p.name} />
                </div>
                <div className="project-info">
                  <strong className="project-name" title={p.name}>
                    {p.name}
                  </strong>
                  <span className="project-meta tabular-nums">
                    {p.width}×{p.height} · {p.layerCount} layers
                  </span>
                </div>
                <div className="project-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      onOpenProject(p.id);
                      onClose();
                    }}
                  >
                    <FolderOpen size={13} />
                    Open
                  </button>
                  <button
                    type="button"
                    className="icon-btn-sm"
                    title="Delete project"
                    aria-label={`Delete ${p.name}`}
                    onClick={() => onDeleteProject(p.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </dialog>
  );
};
