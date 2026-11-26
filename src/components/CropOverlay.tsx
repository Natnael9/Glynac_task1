import React, { useRef } from 'react';
import type { CropRect } from '../types/editor';

type CropHandle = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface CropOverlayProps {
  docWidth: number;
  docHeight: number;
  cropRect: CropRect;
  aspectRatio: number | null;
  zoom: number;
  onChange: (rect: CropRect) => void;
}

export const CropOverlay: React.FC<CropOverlayProps> = ({
  docWidth,
  docHeight,
  cropRect,
  aspectRatio,
  zoom,
  onChange,
}) => {
  const dragRef = useRef<{
    handle: CropHandle;
    startX: number;
    startY: number;
    orig: CropRect;
  } | null>(null);

  const startDrag = (e: React.PointerEvent, handle: CropHandle) => {
    e.stopPropagation();
    e.preventDefault();
    dragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...cropRect },
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = (e.clientX - drag.startX) / zoom;
    const dy = (e.clientY - drag.startY) / zoom;
    const { orig, handle } = drag;
    const minSize = 32;

    let x = orig.x;
    let y = orig.y;
    let w = orig.width;
    let h = orig.height;

    if (handle === 'move') {
      x = Math.max(0, Math.min(docWidth - orig.width, orig.x + dx));
      y = Math.max(0, Math.min(docHeight - orig.height, orig.y + dy));
    } else {
      if (handle.includes('w')) {
        const nextX = Math.max(0, Math.min(orig.x + orig.width - minSize, orig.x + dx));
        w = orig.x + orig.width - nextX;
        x = nextX;
      }
      if (handle.includes('e')) {
        w = Math.max(minSize, Math.min(docWidth - orig.x, orig.width + dx));
      }
      if (handle.includes('n')) {
        const nextY = Math.max(0, Math.min(orig.y + orig.height - minSize, orig.y + dy));
        h = orig.y + orig.height - nextY;
        y = nextY;
      }
      if (handle.includes('s')) {
        h = Math.max(minSize, Math.min(docHeight - orig.y, orig.height + dy));
      }

      if (aspectRatio) {
        if (handle === 'n' || handle === 's') {
          w = Math.min(docWidth - x, Math.max(minSize, h * aspectRatio));
        } else {
          h = Math.min(docHeight - y, Math.max(minSize, w / aspectRatio));
          w = h * aspectRatio;
        }
      }
    }

    onChange({
      x: Math.round(x),
      y: Math.round(y),
      width: Math.round(w),
      height: Math.round(h),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handles: CropHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

  return (
    <div
      className="crop-overlay"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      <div
        className="crop-box"
        style={{
          left: `${cropRect.x * zoom}px`,
          top: `${cropRect.y * zoom}px`,
          width: `${cropRect.width * zoom}px`,
          height: `${cropRect.height * zoom}px`,
        }}
        onPointerDown={(e) => startDrag(e, 'move')}
      >
        <div className="crop-grid" aria-hidden="true">
          <span className="crop-line-v crop-line-v1" />
          <span className="crop-line-v crop-line-v2" />
          <span className="crop-line-h crop-line-h1" />
          <span className="crop-line-h crop-line-h2" />
        </div>
        {handles.map((h) => (
          <button
            key={h}
            type="button"
            className={`transform-handle handle-${h}`}
            aria-label={`Crop ${h}`}
            onPointerDown={(e) => startDrag(e, h)}
          />
        ))}
      </div>
    </div>
  );
};
