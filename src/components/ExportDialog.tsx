import React, { useEffect, useRef, useState } from 'react';
import type { EditorDocument, ExportFormat } from '../types/editor';
import { renderDocumentToCanvas } from '../engine/renderer';
import { Download, Link2, Link2Off, X } from 'lucide-react';

interface ExportDialogProps {
  open: boolean;
  document: EditorDocument;
  onClose: () => void;
}

const MIME_MAP: Record<ExportFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ExportDialog: React.FC<ExportDialogProps> = ({
  open,
  document: doc,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [format, setFormat] = useState<ExportFormat>('png');
  const [quality, setQuality] = useState(92);
  const [outW, setOutW] = useState(doc.width);
  const [outH, setOutH] = useState(doc.height);
  const [lockAspect, setLockAspect] = useState(true);
  const [estimatedSize, setEstimatedSize] = useState<string>('Calculating...');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setOutW(doc.width);
      setOutH(doc.height);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, doc.width, doc.height]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const canvas = window.document.createElement('canvas');
    const scale = outW / doc.width;
    renderDocumentToCanvas(doc, canvas, { scale });
    canvas.toBlob(
      (blob) => {
        if (!cancelled && blob) {
          setEstimatedSize(formatBytes(blob.size));
        }
      },
      MIME_MAP[format],
      format === 'png' ? undefined : quality / 100
    );
    return () => {
      cancelled = true;
    };
  }, [open, doc, format, quality, outW, outH]);

  const handleWidthChange = (val: number) => {
    const w = Math.max(16, val || 16);
    setOutW(w);
    if (lockAspect && doc.width > 0) {
      setOutH(Math.max(16, Math.round((w * doc.height) / doc.width)));
    }
  };

  const handleHeightChange = (val: number) => {
    const h = Math.max(16, val || 16);
    setOutH(h);
    if (lockAspect && doc.height > 0) {
      setOutW(Math.max(16, Math.round((h * doc.width) / doc.height)));
    }
  };

  const handleDownload = () => {
    const canvas = window.document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    renderDocumentToCanvas(doc, canvas, { scale: outW / doc.width });

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = window.document.createElement('a');
        const slug = (doc.name || 'design').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        a.href = url;
        a.download = `${slug}.${format === 'jpeg' ? 'jpg' : format}`;
        a.click();
        URL.revokeObjectURL(url);
        onClose();
      },
      MIME_MAP[format],
      format === 'png' ? undefined : quality / 100
    );
  };

  return (
    <dialog
      ref={dialogRef}
      className="studio-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-header">
        <h2>Export Image</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>
      </div>

      <div className="dialog-body">
        <div className="field-group">
          <span className="control-label">Format</span>
          <div className="segmented-3">
            {(['png', 'jpeg', 'webp'] as ExportFormat[]).map((f) => (
              <button
                key={f}
                type="button"
                className={`segment-btn ${format === f ? 'is-active' : ''}`}
                onClick={() => setFormat(f)}
              >
                {f === 'jpeg' ? 'JPG' : f.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {format !== 'png' && (
          <div className="slider-field">
            <div className="slider-field-head">
              <label htmlFor="export-quality">Quality</label>
              <span className="tabular-nums slider-val">{quality}%</span>
            </div>
            <input
              id="export-quality"
              type="range"
              min={10}
              max={100}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
            />
          </div>
        )}

        <div className="field-group">
          <div className="section-header">
            <span className="control-label">Dimensions</span>
            <button
              type="button"
              className="btn-ghost-sm"
              onClick={() => setLockAspect((v) => !v)}
            >
              {lockAspect ? <Link2 size={13} /> : <Link2Off size={13} />}
              {lockAspect ? 'Locked' : 'Free'}
            </button>
          </div>
          <div className="resize-inputs">
            <label className="num-field">
              <span>W</span>
              <input
                type="number"
                min={16}
                max={8000}
                className="studio-input tabular-nums"
                value={outW}
                onChange={(e) => handleWidthChange(Number(e.target.value))}
              />
            </label>
            <label className="num-field">
              <span>H</span>
              <input
                type="number"
                min={16}
                max={8000}
                className="studio-input tabular-nums"
                value={outH}
                onChange={(e) => handleHeightChange(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="scale-pills">
            {[0.5, 1, 2].map((mult) => (
              <button
                key={mult}
                type="button"
                className="preset-chip"
                onClick={() => {
                  setOutW(Math.round(doc.width * mult));
                  setOutH(Math.round(doc.height * mult));
                }}
              >
                {mult}x
              </button>
            ))}
          </div>
        </div>

        <div className="export-summary">
          <span>Estimated size</span>
          <strong className="tabular-nums">{estimatedSize}</strong>
        </div>
      </div>

      <div className="dialog-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary" onClick={handleDownload}>
          <Download size={14} />
          Download {format === 'jpeg' ? 'JPG' : format.toUpperCase()}
        </button>
      </div>
    </dialog>
  );
};
