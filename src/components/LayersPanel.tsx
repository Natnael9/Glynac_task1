import React, { useState } from 'react';
import type { BlendMode, Layer } from '../types/editor';
import { BLEND_MODES } from '../state/presets';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Lock,
  Square,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';

interface LayersPanelProps {
  layers: Layer[];
  selectedLayerId: string | null;
  onSelectLayer: (id: string | null) => void;
  onToggleVisible: (id: string) => void;
  onToggleLock: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onOpacityLive: (id: string, opacity: number) => void;
  onOpacityCommit: (id: string, opacity: number) => void;
  onBlendModeChange: (id: string, blendMode: BlendMode) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export const LayersPanel: React.FC<LayersPanelProps> = ({
  layers,
  selectedLayerId,
  onSelectLayer,
  onToggleVisible,
  onToggleLock,
  onReorder,
  onOpacityLive,
  onOpacityCommit,
  onBlendModeChange,
  onDuplicate,
  onDelete,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? null;

  // Display top-most layer first
  const reversed = layers
    .map((layer, idx) => ({ layer, idx }))
    .reverse();

  const renderTypeIcon = (layer: Layer) => {
    if (layer.type === 'image') return <ImageIcon size={14} />;
    if (layer.type === 'text') return <Type size={14} />;
    return <Square size={14} />;
  };

  return (
    <div className="panel-section">
      {selectedLayer && (
        <div className="layer-controls-bar">
          <div className="control-row">
            <label className="control-label" htmlFor="layer-blend">
              Blend
            </label>
            <select
              id="layer-blend"
              className="studio-select"
              disabled={selectedLayer.locked}
              value={selectedLayer.blendMode}
              onChange={(e) =>
                onBlendModeChange(selectedLayer.id, e.target.value as BlendMode)
              }
            >
              {BLEND_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div className="control-row">
            <label className="control-label" htmlFor="layer-opacity">
              Opacity
            </label>
            <div className="slider-wrap">
              <input
                id="layer-opacity"
                type="range"
                min={0}
                max={100}
                disabled={selectedLayer.locked}
                value={Math.round(selectedLayer.opacity * 100)}
                onChange={(e) =>
                  onOpacityLive(selectedLayer.id, Number(e.target.value) / 100)
                }
                onPointerUp={(e) =>
                  onOpacityCommit(
                    selectedLayer.id,
                    Number((e.target as HTMLInputElement).value) / 100
                  )
                }
              />
              <span className="tabular-nums slider-val">
                {Math.round(selectedLayer.opacity * 100)}%
              </span>
            </div>
          </div>
        </div>
      )}

      {layers.length === 0 ? (
        <p className="panel-empty">No layers yet. Open an image or add text/shapes.</p>
      ) : (
        <ul className="layer-list" role="listbox" aria-label="Layers">
          {reversed.map(({ layer, idx }) => {
            const isSelected = layer.id === selectedLayerId;
            return (
              <li
                key={layer.id}
                draggable={!layer.locked}
                onDragStart={() => {
                  if (!layer.locked) setDragIndex(idx);
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== idx && !layer.locked) {
                    onReorder(dragIndex, idx);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={`layer-item ${isSelected ? 'is-selected' : ''} ${
                  !layer.visible ? 'is-hidden' : ''
                }`}
                onClick={() => onSelectLayer(layer.id)}
              >
                <span className="layer-icon" aria-hidden="true">
                  {renderTypeIcon(layer)}
                </span>
                <span className="layer-name" title={layer.name}>
                  {layer.name}
                </span>
                <div
                  className="layer-actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="icon-btn-sm"
                    title="Move up"
                    aria-label={`Move ${layer.name} up`}
                    disabled={layer.locked || idx === layers.length - 1}
                    onClick={() => onReorder(idx, idx + 1)}
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn-sm"
                    title="Move down"
                    aria-label={`Move ${layer.name} down`}
                    disabled={layer.locked || idx === 0}
                    onClick={() => onReorder(idx, idx - 1)}
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn-sm"
                    title={layer.visible ? 'Hide layer' : 'Show layer'}
                    aria-label={layer.visible ? 'Hide layer' : 'Show layer'}
                    onClick={() => onToggleVisible(layer.id)}
                  >
                    {layer.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>
                  <button
                    type="button"
                    className="icon-btn-sm"
                    title={layer.locked ? 'Unlock layer' : 'Lock layer'}
                    aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
                    onClick={() => onToggleLock(layer.id)}
                  >
                    {layer.locked ? <Lock size={13} /> : <Unlock size={13} />}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {selectedLayer && (
        <div className="panel-footer-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onDuplicate(selectedLayer.id)}
          >
            <Copy size={13} />
            Duplicate
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={selectedLayer.locked}
            onClick={() => onDelete(selectedLayer.id)}
          >
            <Trash2 size={13} />
            Delete
          </button>
        </div>
      )}
    </div>
  );
};
