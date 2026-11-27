import React, { useEffect, useRef, useState } from 'react';
import type { Layer, TextLayer, ToolId } from '../types/editor';
import { Move, RotateCw } from 'lucide-react';

type HandleKind = 'move' | 'rotate' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface TransformOverlayProps {
  layers: Layer[];
  selectedLayerId: string | null;
  zoom: number;
  activeTool: ToolId;
  spacePressed: boolean;
  onSelectLayer: (id: string | null) => void;
  onLiveLayerChange: (layer: Layer) => void;
  onCommitLayerChange: (layer: Layer, label: string) => void;
}

function pointInLayer(docX: number, docY: number, layer: Layer): boolean {
  const cx = layer.x + layer.width / 2;
  const cy = layer.y + layer.height / 2;
  const rad = (-layer.rotation * Math.PI) / 180;
  const dx = docX - cx;
  const dy = docY - cy;
  const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
  const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
  const pad = 6;
  return (
    Math.abs(lx) <= layer.width / 2 + pad &&
    Math.abs(ly) <= layer.height / 2 + pad
  );
}

export const TransformOverlay: React.FC<TransformOverlayProps> = ({
  layers,
  selectedLayerId,
  zoom,
  activeTool,
  spacePressed,
  onSelectLayer,
  onLiveLayerChange,
  onCommitLayerChange,
}) => {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [rotatingAngle, setRotatingAngle] = useState<number | null>(null);

  useEffect(() => {
    if (editingTextId && textAreaRef.current) {
      textAreaRef.current.focus();
      textAreaRef.current.select();
    }
  }, [editingTextId]);
  const dragRef = useRef<{
    kind: HandleKind;
    startX: number;
    startY: number;
    orig: Layer;
    latest: Layer;
  } | null>(null);

  if (activeTool === 'crop' || activeTool === 'pan' || spacePressed) {
    return null;
  }

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? null;

  const toDocCoords = (clientX: number, clientY: number) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left) / zoom,
      y: (clientY - rect.top) / zoom,
    };
  };

  const handleBackgroundPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if (editingTextId) {
      setEditingTextId(null);
    }
    const { x, y } = toDocCoords(e.clientX, e.clientY);
    // Hit test from top layer down
    let hit: Layer | null = null;
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i];
      if (l.visible && !l.locked && pointInLayer(x, y, l)) {
        hit = l;
        break;
      }
    }
    onSelectLayer(hit ? hit.id : null);
    if (hit) {
      e.stopPropagation();
      startDrag(e, 'move', hit);
    }
  };

  const startDrag = (e: React.PointerEvent, kind: HandleKind, layer: Layer) => {
    if (layer.locked) return;
    e.stopPropagation();
    e.preventDefault();
    const { x, y } = toDocCoords(e.clientX, e.clientY);
    dragRef.current = {
      kind,
      startX: x,
      startY: y,
      orig: structuredClone(layer),
      latest: structuredClone(layer),
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const { x, y } = toDocCoords(e.clientX, e.clientY);
    const dx = x - drag.startX;
    const dy = y - drag.startY;
    const orig = drag.orig;
    let next = structuredClone(orig);

    if (drag.kind === 'move') {
      if (e.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) next.x = Math.round(orig.x + dx);
        else next.y = Math.round(orig.y + dy);
      } else {
        next.x = Math.round(orig.x + dx);
        next.y = Math.round(orig.y + dy);
      }
    } else if (drag.kind === 'rotate') {
      const cx = orig.x + orig.width / 2;
      const cy = orig.y + orig.height / 2;
      const angle = (Math.atan2(y - cy, x - cx) * 180) / Math.PI + 90;
      const normalized = e.shiftKey ? Math.round(angle / 15) * 15 : Math.round(angle);
      next.rotation = normalized;
      setRotatingAngle(((normalized % 360) + 360) % 360);
    } else {
      // Resize in layer's local coordinate space
      const rad = (-orig.rotation * Math.PI) / 180;
      const ldx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ldy = dx * Math.sin(rad) + dy * Math.cos(rad);

      let nw = orig.width;
      let nh = orig.height;
      let ox = 0;
      let oy = 0;
      const minSize = 16;

      if (drag.kind.includes('e')) {
        nw = Math.max(minSize, orig.width + ldx);
        ox = (nw - orig.width) / 2;
      }
      if (drag.kind.includes('w')) {
        nw = Math.max(minSize, orig.width - ldx);
        ox = -(nw - orig.width) / 2;
      }
      if (drag.kind.includes('s')) {
        nh = Math.max(minSize, orig.height + ldy);
        oy = (nh - orig.height) / 2;
      }
      if (drag.kind.includes('n')) {
        nh = Math.max(minSize, orig.height - ldy);
        oy = -(nh - orig.height) / 2;
      }

      if (e.shiftKey && drag.kind.length === 2 && orig.height > 0) {
        const aspect = orig.width / orig.height;
        nh = Math.max(minSize, nw / aspect);
      }

      const wrad = (orig.rotation * Math.PI) / 180;
      const wx = ox * Math.cos(wrad) - oy * Math.sin(wrad);
      const wy = ox * Math.sin(wrad) + oy * Math.cos(wrad);

      const cx = orig.x + orig.width / 2 + wx;
      const cy = orig.y + orig.height / 2 + wy;

      next.width = Math.round(nw);
      next.height = Math.round(nh);
      next.x = Math.round(cx - nw / 2);
      next.y = Math.round(cy - nh / 2);
    }

    drag.latest = next;
    onLiveLayerChange(next);
  };

  const handlePointerUp = () => {
    setRotatingAngle(null);
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    const changed =
      drag.latest.x !== drag.orig.x ||
      drag.latest.y !== drag.orig.y ||
      drag.latest.width !== drag.orig.width ||
      drag.latest.height !== drag.orig.height ||
      drag.latest.rotation !== drag.orig.rotation;
    if (changed) {
      const label =
        drag.kind === 'move'
          ? `Move ${drag.orig.name}`
          : drag.kind === 'rotate'
          ? `Rotate ${drag.orig.name}`
          : `Resize ${drag.orig.name}`;
      onCommitLayerChange(drag.latest, label);
    }
  };

  const handles: HandleKind[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

  return (
    <div
      ref={overlayRef}
      className="transform-overlay"
      onPointerDown={handleBackgroundPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {selectedLayer && selectedLayer.visible && (
        <div
          className={`transform-box ${selectedLayer.locked ? 'is-locked' : ''}`}
          style={{
            left: `${selectedLayer.x * zoom}px`,
            top: `${selectedLayer.y * zoom}px`,
            width: `${selectedLayer.width * zoom}px`,
            height: `${selectedLayer.height * zoom}px`,
            transform: `rotate(${selectedLayer.rotation}deg)`,
          }}
          onPointerDown={(e) => {
            if (editingTextId === selectedLayer.id) return;
            startDrag(e, 'move', selectedLayer);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (selectedLayer.type === 'text' && !selectedLayer.locked) {
              if (selectedLayer.text === 'Double-click to edit') {
                onLiveLayerChange({ ...selectedLayer, text: '' });
              }
              setEditingTextId(selectedLayer.id);
            }
          }}
        >
          {!selectedLayer.locked && (
            <>
              <div
                className="transform-rotate-stem"
                aria-hidden="true"
              />
              <button
                type="button"
                className="transform-handle handle-rotate"
                title="Hold and drag to rotate (Shift snaps 15°)"
                aria-label="Rotate layer"
                onPointerDown={(e) => startDrag(e, 'rotate', selectedLayer)}
              >
                <RotateCw size={12} />
                {rotatingAngle !== null && (
                  <span className="rotate-angle-badge tabular-nums">
                    {rotatingAngle}°
                  </span>
                )}
              </button>
              {handles.map((h) => (
                <button
                  key={h}
                  type="button"
                  className={`transform-handle handle-${h}`}
                  aria-label={`Resize ${h}`}
                  onPointerDown={(e) => startDrag(e, h, selectedLayer)}
                />
              ))}
              {editingTextId !== selectedLayer.id && (
                <button
                  type="button"
                  className="transform-move-grip"
                  title="Pick and move layer"
                  aria-label="Pick and move layer"
                  onPointerDown={(e) => startDrag(e, 'move', selectedLayer)}
                >
                  <Move size={14} />
                </button>
              )}
            </>
          )}

          {editingTextId === selectedLayer.id && selectedLayer.type === 'text' && (
            <textarea
              ref={textAreaRef}
              autoFocus
              className="inline-text-editor"
              placeholder="Type your text..."
              value={(selectedLayer as TextLayer).text}
              style={{
                fontFamily: (selectedLayer as TextLayer).fontFamily,
                fontSize: `${(selectedLayer as TextLayer).fontSize * zoom}px`,
                fontWeight: (selectedLayer as TextLayer).fontWeight,
                color: (selectedLayer as TextLayer).color,
                textAlign: (selectedLayer as TextLayer).align,
                lineHeight: (selectedLayer as TextLayer).lineHeight,
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) => {
                onLiveLayerChange({
                  ...selectedLayer,
                  text: e.target.value,
                });
              }}
              onBlur={(e) => {
                setEditingTextId(null);
                const finalText = e.target.value.trim() === '' ? 'Double-click to edit' : e.target.value;
                onCommitLayerChange(
                  {
                    ...selectedLayer,
                    text: finalText,
                    name: finalText.slice(0, 22) || 'Text Layer',
                  },
                  'Edit Text'
                );
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.currentTarget.blur();
                }
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};
