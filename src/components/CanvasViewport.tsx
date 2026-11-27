import React, { useEffect, useRef, useState } from 'react';
import type { CropRect, EditorDocument, ToolId } from '../types/editor';
import { renderDocumentToCanvas } from '../engine/renderer';
import { loadImage } from '../engine/imageCache';
import { ArrowLeftRight, ImagePlus, Sparkles } from 'lucide-react';

interface CanvasViewportProps {
  document: EditorDocument;
  zoom: number;
  pan: { x: number; y: number };
  onZoomChange: (zoom: number) => void;
  onPanChange: (pan: { x: number; y: number }) => void;
  onFitRequest: (viewportWidth: number, viewportHeight: number) => void;
  activeTool: ToolId;
  spacePressed: boolean;
  compareMode: boolean;
  compareSplit: number; // 0..1
  onCompareSplitChange: (split: number) => void;
  onOpenFileDrop: (file: File) => void;
  onLoadSample: () => void;
  onTriggerOpenFile: () => void;
  showEmptyPrompt: boolean;
  cropRect: CropRect | null;
  children?: React.ReactNode; // Overlay slot for transform handles & crop box
}

export const CanvasViewport: React.FC<CanvasViewportProps> = ({
  document: doc,
  zoom,
  pan,
  onZoomChange,
  onPanChange,
  onFitRequest,
  activeTool,
  spacePressed,
  compareMode,
  compareSplit,
  onCompareSplitChange,
  onOpenFileDrop,
  onLoadSample,
  onTriggerOpenFile,
  showEmptyPrompt,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const afterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const beforeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [imageTick, setImageTick] = useState(0);
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const draggingSplitRef = useRef(false);

  // Ensure all image layers are loaded and re-render when they finish
  useEffect(() => {
    let cancelled = false;
    const imageLayers = doc.layers.filter((l) => l.type === 'image');
    for (const layer of imageLayers) {
      loadImage(layer.src)
        .then(() => {
          if (!cancelled) setImageTick((t) => t + 1);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [doc.layers]);

  // Render main (after) and before canvases
  useEffect(() => {
    if (afterCanvasRef.current) {
      renderDocumentToCanvas(doc, afterCanvasRef.current);
    }
    if (compareMode && beforeCanvasRef.current) {
      const hasBase = doc.layers.some((l) => l.type === 'image' && l.isBase);
      renderDocumentToCanvas(doc, beforeCanvasRef.current, {
        skipAdjustments: true,
        baseOnly: hasBase,
      });
    }
  }, [doc, compareMode, imageTick]);

  // Initial fit on mount, document dimension change, or viewport resize / orientation change
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const fitNow = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        onFitRequest(rect.width, rect.height);
      }
    };
    fitNow();
    const observer = new ResizeObserver(() => {
      fitNow();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [doc.id, doc.width, doc.height, onFitRequest]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    const nextZoom = Math.min(8, Math.max(0.1, zoom * factor));
    const scaleRatio = nextZoom / zoom;

    // Cursor-centered zoom
    const cx = e.clientX - rect.left - rect.width / 2;
    const cy = e.clientY - rect.top - rect.height / 2;

    onPanChange({
      x: cx - (cx - pan.x) * scaleRatio,
      y: cy - (cy - pan.y) * scaleRatio,
    });
    onZoomChange(nextZoom);
  };

  const isPanMode = activeTool === 'pan' || spacePressed;

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.empty-canvas-card, button, a, input, select, textarea')) {
      return;
    }
    if (isPanMode || e.button === 1) {
      e.preventDefault();
      setIsPanning(true);
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (draggingSplitRef.current && afterCanvasRef.current) {
      const rect = afterCanvasRef.current.getBoundingClientRect();
      const nextSplit = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      onCompareSplitChange(nextSplit);
      return;
    }

    if (isPanning && panStartRef.current) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      onPanChange({
        x: panStartRef.current.panX + dx,
        y: panStartRef.current.panY + dy,
      });
    }
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    panStartRef.current = null;
    draggingSplitRef.current = false;
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onOpenFileDrop(file);
    }
  };

  const stageW = doc.width * zoom;
  const stageH = doc.height * zoom;
  const isBlankWorkspace = doc.layers.length === 0;

  return (
    <div
      ref={containerRef}
      className={`canvas-viewport ${isPanMode ? 'cursor-grab' : ''} ${isPanning ? 'cursor-grabbing' : ''}`}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={handleDrop}
    >
      <div
        className="canvas-stage"
        style={{
          width: `${stageW}px`,
          height: `${stageH}px`,
          transform: `translate(${pan.x}px, ${pan.y}px)`,
        }}
      >
        <div className="canvas-checkerboard" />

        <canvas
          ref={afterCanvasRef}
          className="canvas-surface"
          style={{ width: `${stageW}px`, height: `${stageH}px` }}
        />

        {compareMode && (
          <>
            <canvas
              ref={beforeCanvasRef}
              className="canvas-surface canvas-before"
              style={{
                width: `${stageW}px`,
                height: `${stageH}px`,
                clipPath: `inset(0 ${(1 - compareSplit) * 100}% 0 0)`,
              }}
            />
            <div
              className="compare-divider"
              style={{ left: `${compareSplit * 100}%` }}
              onPointerDown={(e) => {
                e.stopPropagation();
                draggingSplitRef.current = true;
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              }}
            >
              <div className="compare-handle" title="Drag to compare Before / After">
                <ArrowLeftRight size={13} />
              </div>
              <span className="compare-badge compare-badge-before">Before</span>
              <span className="compare-badge compare-badge-after">After</span>
            </div>
          </>
        )}

        {/* Interactive Overlay Layer (Transform Handles / Crop Box) */}
        <div className="canvas-overlay-layer">{children}</div>
      </div>

      {isBlankWorkspace && showEmptyPrompt && (
        <div className="empty-canvas-hint">
          <div className="empty-canvas-card">
            <p className="empty-canvas-title">Drop an image to start editing</p>
            <p className="empty-canvas-sub">
              Supports PNG, JPG, WebP — or add text &amp; shapes directly onto the canvas.
            </p>
            <div className="empty-canvas-actions">
              <button type="button" className="btn btn-primary" onClick={onTriggerOpenFile}>
                <ImagePlus size={15} />
                Open Image
              </button>
              <button type="button" className="btn btn-secondary" onClick={onLoadSample}>
                <Sparkles size={15} />
                Load Sample Photo
              </button>
            </div>
          </div>
        </div>
      )}

      {isDraggingFile && (
        <div className="drop-overlay">
          <div className="drop-overlay-box">Drop image to open on canvas</div>
        </div>
      )}
    </div>
  );
};
