import React, { useRef } from 'react';
import type { Layer, ShapeKind, ShapeLayer, TextLayer } from '../types/editor';
import { FONT_FAMILIES } from '../state/presets';
import { AlignCenter, AlignLeft, AlignRight, Lock, RotateCcw } from 'lucide-react';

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
  const dialRef = useRef<HTMLDivElement | null>(null);
  const dialLatestRef = useRef<number>(layer.rotation);
  const dialStartRef = useRef<number>(layer.rotation);

  const computeDialAngle = (clientX: number, clientY: number, snap15: boolean) => {
    const rect = dialRef.current?.getBoundingClientRect();
    if (!rect) return layer.rotation;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const raw = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI + 90;
    const deg = ((Math.round(raw) % 360) + 360) % 360;
    return snap15 ? Math.round(deg / 15) * 15 : deg;
  };

  return (
    <div className="panel-section">
      <div className="section-header">
        <span className="section-title">Transform</span>
        {layer.locked && (
          <span className="locked-badge">
            <Lock size={11} />
            Locked
          </span>
        )}
      </div>
      <fieldset disabled={layer.locked} className="locked-fieldset">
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

      <div className="rotation-dial-row">
        <div
          ref={dialRef}
          role="slider"
          tabIndex={0}
          aria-label="Hold and drag to rotate layer"
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(((layer.rotation % 360) + 360) % 360)}
          title="Hold and drag around the dial to rotate (Shift snaps 15°)"
          className="rotation-dial"
          onPointerDown={(e) => {
            if (layer.locked) return;
            e.preventDefault();
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            dialStartRef.current = layer.rotation;
            const next = computeDialAngle(e.clientX, e.clientY, e.shiftKey);
            dialLatestRef.current = next;
            onLiveChange({ ...layer, rotation: next });
          }}
          onPointerMove={(e) => {
            if (e.buttons !== 1 || layer.locked) return;
            const next = computeDialAngle(e.clientX, e.clientY, e.shiftKey);
            dialLatestRef.current = next;
            onLiveChange({ ...layer, rotation: next });
          }}
          onPointerUp={() => {
            if (layer.locked) return;
            if (dialLatestRef.current !== dialStartRef.current) {
              onCommitChange(
                { ...layer, rotation: dialLatestRef.current },
                `Rotate ${layer.name}`
              );
            }
          }}
          onKeyDown={(e) => {
            if (layer.locked) return;
            const step = e.shiftKey ? 15 : 5;
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
              e.preventDefault();
              onCommitChange(
                { ...layer, rotation: (layer.rotation + step + 360) % 360 },
                `Rotate ${layer.name}`
              );
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
              e.preventDefault();
              onCommitChange(
                { ...layer, rotation: (layer.rotation - step + 360) % 360 },
                `Rotate ${layer.name}`
              );
            }
          }}
        >
          <div
            className="rotation-dial-needle"
            style={{ transform: `rotate(${layer.rotation}deg)` }}
          />
          <span className="rotation-dial-center" />
        </div>
        <div className="rotation-dial-info">
          <span className="rotation-dial-label">Hold &amp; drag dial</span>
          <div className="rotation-dial-sub">
            <span className="tabular-nums">
              {Math.round(((layer.rotation % 360) + 360) % 360)}°
            </span>
            {layer.rotation !== 0 && (
              <button
                type="button"
                className="btn-ghost-sm"
                onClick={() =>
                  onCommitChange({ ...layer, rotation: 0 }, `Reset Rotation`)
                }
              >
                <RotateCcw size={11} />
                0°
              </button>
            )}
          </div>
        </div>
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
      </fieldset>
    </div>
  );
};
