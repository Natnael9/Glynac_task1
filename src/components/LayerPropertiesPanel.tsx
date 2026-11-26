import React from 'react';
import type { Layer, ShapeKind, ShapeLayer, TextLayer } from '../types/editor';
import { FONT_FAMILIES } from '../state/presets';
import { AlignCenter, AlignLeft, AlignRight } from 'lucide-react';

interface LayerPropertiesPanelProps {
  layer: Layer;
  onLiveChange: (layer: Layer) => void;
  onCommitChange: (layer: Layer, label: string) => void;
}

export const LayerPropertiesPanel: React.FC<LayerPropertiesPanelProps> = ({
  layer,
  onLiveChange,
  onCommitChange,
}) => {
  return (
    <div className="panel-section">
      <div className="section-header">
        <span className="section-title">Transform</span>
      </div>
      <div className="transform-grid">
        <label className="num-field">
          <span>X</span>
          <input
            type="number"
            className="studio-input tabular-nums"
            value={Math.round(layer.x)}
            onChange={(e) =>
              onCommitChange({ ...layer, x: Number(e.target.value) }, `Move ${layer.name}`)
            }
          />
        </label>
        <label className="num-field">
          <span>Y</span>
          <input
            type="number"
            className="studio-input tabular-nums"
            value={Math.round(layer.y)}
            onChange={(e) =>
              onCommitChange({ ...layer, y: Number(e.target.value) }, `Move ${layer.name}`)
            }
          />
        </label>
        <label className="num-field">
          <span>W</span>
          <input
            type="number"
            min={8}
            className="studio-input tabular-nums"
            value={Math.round(layer.width)}
            onChange={(e) =>
              onCommitChange(
                { ...layer, width: Math.max(8, Number(e.target.value)) },
                `Resize ${layer.name}`
              )
            }
          />
        </label>
        <label className="num-field">
          <span>H</span>
          <input
            type="number"
            min={8}
            className="studio-input tabular-nums"
            value={Math.round(layer.height)}
            onChange={(e) =>
              onCommitChange(
                { ...layer, height: Math.max(8, Number(e.target.value)) },
                `Resize ${layer.name}`
              )
            }
          />
        </label>
        <label className="num-field">
          <span>Rot°</span>
          <input
            type="number"
            className="studio-input tabular-nums"
            value={Math.round(layer.rotation)}
            onChange={(e) =>
              onCommitChange(
                { ...layer, rotation: Number(e.target.value) },
                `Rotate ${layer.name}`
              )
            }
          />
        </label>
      </div>

      {layer.type === 'text' && (
        <>
          <hr className="panel-divider" />
          <div className="section-header">
            <span className="section-title">Typography</span>
          </div>
          <div className="props-stack">
            <textarea
              rows={2}
              className="studio-textarea"
              value={(layer as TextLayer).text}
              onChange={(e) =>
                onLiveChange({ ...layer, text: e.target.value })
              }
              onBlur={(e) =>
                onCommitChange({ ...layer, text: e.target.value }, 'Edit Text')
              }
            />
            <select
              className="studio-select"
              value={(layer as TextLayer).fontFamily}
              onChange={(e) =>
                onCommitChange(
                  { ...layer, fontFamily: e.target.value },
                  'Change Font'
                )
              }
            >
              {FONT_FAMILIES.map((f) => (
                <option key={f} value={f}>
                  {f.split(',')[0]}
                </option>
              ))}
            </select>
            <div className="control-row-split">
              <label className="num-field">
                <span>Size</span>
                <input
                  type="number"
                  min={8}
                  max={400}
                  className="studio-input tabular-nums"
                  value={(layer as TextLayer).fontSize}
                  onChange={(e) =>
                    onCommitChange(
                      { ...layer, fontSize: Math.max(8, Number(e.target.value)) },
                      'Change Font Size'
                    )
                  }
                />
              </label>
              <label className="num-field">
                <span>Color</span>
                <input
                  type="color"
                  className="color-input"
                  value={(layer as TextLayer).color}
                  onChange={(e) =>
                    onCommitChange({ ...layer, color: e.target.value }, 'Text Color')
                  }
                />
              </label>
            </div>
            <div className="align-group">
              {(['left', 'center', 'right'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  className={`btn btn-secondary btn-sm ${
                    (layer as TextLayer).align === a ? 'is-active' : ''
                  }`}
                  onClick={() =>
                    onCommitChange({ ...layer, align: a }, 'Text Align')
                  }
                >
                  {a === 'left' ? (
                    <AlignLeft size={14} />
                  ) : a === 'center' ? (
                    <AlignCenter size={14} />
                  ) : (
                    <AlignRight size={14} />
                  )}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {layer.type === 'shape' && (
        <>
          <hr className="panel-divider" />
          <div className="section-header">
            <span className="section-title">Shape Style</span>
          </div>
          <div className="props-stack">
            <div className="control-row">
              <span className="control-label">Kind</span>
              <select
                className="studio-select"
                value={(layer as ShapeLayer).shapeKind}
                onChange={(e) =>
                  onCommitChange(
                    { ...layer, shapeKind: e.target.value as ShapeKind },
                    'Change Shape'
                  )
                }
              >
                <option value="rect">Rectangle</option>
                <option value="ellipse">Ellipse</option>
                <option value="triangle">Triangle</option>
                <option value="line">Line</option>
              </select>
            </div>
            <div className="control-row-split">
              <label className="num-field">
                <span>Fill</span>
                <input
                  type="color"
                  className="color-input"
                  value={
                    (layer as ShapeLayer).fill === 'transparent'
                      ? '#3b82f6'
                      : (layer as ShapeLayer).fill
                  }
                  onChange={(e) =>
                    onCommitChange({ ...layer, fill: e.target.value }, 'Shape Fill')
                  }
                />
              </label>
              <label className="num-field">
                <span>Stroke</span>
                <input
                  type="color"
                  className="color-input"
                  value={
                    (layer as ShapeLayer).stroke === 'transparent'
                      ? '#ffffff'
                      : (layer as ShapeLayer).stroke
                  }
                  onChange={(e) =>
                    onCommitChange({ ...layer, stroke: e.target.value }, 'Shape Stroke')
                  }
                />
              </label>
            </div>
            <div className="control-row-split">
              <label className="num-field">
                <span>Border</span>
                <input
                  type="number"
                  min={0}
                  max={60}
                  className="studio-input tabular-nums"
                  value={(layer as ShapeLayer).strokeWidth}
                  onChange={(e) =>
                    onCommitChange(
                      { ...layer, strokeWidth: Math.max(0, Number(e.target.value)) },
                      'Stroke Width'
                    )
                  }
                />
              </label>
              {(layer as ShapeLayer).shapeKind === 'rect' && (
                <label className="num-field">
                  <span>Radius</span>
                  <input
                    type="number"
                    min={0}
                    max={300}
                    className="studio-input tabular-nums"
                    value={(layer as ShapeLayer).cornerRadius}
                    onChange={(e) =>
                      onCommitChange(
                        { ...layer, cornerRadius: Math.max(0, Number(e.target.value)) },
                        'Corner Radius'
                      )
                    }
                  />
                </label>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
