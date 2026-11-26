import React, { useEffect, useState } from 'react';
import type { CropRect } from '../types/editor';
import { ASPECT_PRESETS } from '../state/presets';
import {
  Check,
  FlipHorizontal2,
  FlipVertical2,
  Link2,
  Link2Off,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';

interface CropTransformPanelProps {
  docWidth: number;
  docHeight: number;
  cropRect: CropRect;
  aspectPresetId: string;
  onSelectAspect: (presetId: string, ratio: number | null) => void;
  onApplyCrop: () => void;
  onCancelCrop: () => void;
  onRotate: (dir: 'cw' | 'ccw') => void;
  onFlip: (axis: 'x' | 'y') => void;
  onResize: (width: number, height: number) => void;
}

export const CropTransformPanel: React.FC<CropTransformPanelProps> = ({
  docWidth,
  docHeight,
  cropRect,
  aspectPresetId,
  onSelectAspect,
  onApplyCrop,
  onCancelCrop,
  onRotate,
  onFlip,
  onResize,
}) => {
  const [resizeW, setResizeW] = useState(docWidth);
  const [resizeH, setResizeH] = useState(docHeight);
  const [lockAspect, setLockAspect] = useState(true);

  useEffect(() => {
    setResizeW(docWidth);
    setResizeH(docHeight);
  }, [docWidth, docHeight]);

  const handleWidthChange = (val: number) => {
    const clean = Math.max(16, val || 16);
    setResizeW(clean);
    if (lockAspect && docWidth > 0) {
      setResizeH(Math.max(16, Math.round((clean * docHeight) / docWidth)));
    }
  };

  const handleHeightChange = (val: number) => {
    const clean = Math.max(16, val || 16);
    setResizeH(clean);
    if (lockAspect && docHeight > 0) {
      setResizeW(Math.max(16, Math.round((clean * docWidth) / docHeight)));
    }
  };

  return (
    <div className="panel-section">
      <div className="section-header">
        <span className="section-title">Crop Aspect Ratio</span>
      </div>
      <div className="presets-grid">
        {ASPECT_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`preset-chip ${aspectPresetId === p.id ? 'is-active' : ''}`}
            onClick={() => onSelectAspect(p.id, p.ratio)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="crop-readout tabular-nums">
        <span>W: {cropRect.width}px</span>
        <span>H: {cropRect.height}px</span>
      </div>

      <div className="panel-footer-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={onApplyCrop}>
          <Check size={13} />
          Apply Crop
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onCancelCrop}>
          <X size={13} />
          Cancel
        </button>
      </div>

      <hr className="panel-divider" />

      <div className="section-header">
        <span className="section-title">Orientation</span>
      </div>
      <div className="action-grid-4">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          title="Rotate 90° CCW"
          onClick={() => onRotate('ccw')}
        >
          <RotateCcw size={14} />
          90°
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          title="Rotate 90° CW"
          onClick={() => onRotate('cw')}
        >
          <RotateCw size={14} />
          90°
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          title="Flip Horizontal"
          onClick={() => onFlip('x')}
        >
          <FlipHorizontal2 size={14} />
          Flip H
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          title="Flip Vertical"
          onClick={() => onFlip('y')}
        >
          <FlipVertical2 size={14} />
          Flip V
        </button>
      </div>

      <hr className="panel-divider" />

      <div className="section-header">
        <span className="section-title">Resize Canvas</span>
        <button
          type="button"
          className="btn-ghost-sm"
          title={lockAspect ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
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
            value={resizeW}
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
            value={resizeH}
            onChange={(e) => handleHeightChange(Number(e.target.value))}
          />
        </label>
      </div>

      <button
        type="button"
        className="btn btn-secondary btn-sm full-width"
        disabled={resizeW === docWidth && resizeH === docHeight}
        onClick={() => onResize(resizeW, resizeH)}
      >
        Apply Resize
      </button>
    </div>
  );
};
