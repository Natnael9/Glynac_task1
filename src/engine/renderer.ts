import type {
  Adjustments,
  EditorDocument,
  Layer,
  ShapeLayer,
  TextLayer,
} from '../types/editor';
import { getCachedImage } from './imageCache';

export function buildFilterString(adj: Adjustments): string {
  const b = Math.max(0, 1 + adj.brightness / 100);
  const c = Math.max(0, 1 + adj.contrast / 100);
  const s = Math.max(0, 1 + adj.saturation / 100);
  const blur = Math.max(0, adj.blur);
  return `brightness(${b.toFixed(3)}) contrast(${c.toFixed(3)}) saturate(${s.toFixed(3)}) blur(${blur.toFixed(1)}px)`;
}

export function hasActiveAdjustments(adj: Adjustments): boolean {
  return (
    adj.brightness !== 0 ||
    adj.contrast !== 0 ||
    adj.saturation !== 0 ||
    adj.blur !== 0
  );
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawShapeLayer(ctx: CanvasRenderingContext2D, layer: ShapeLayer) {
  const hw = layer.width / 2;
  const hh = layer.height / 2;

  ctx.save();
  if (layer.shapeKind === 'rect') {
    drawRoundedRect(ctx, -hw, -hh, layer.width, layer.height, layer.cornerRadius);
    if (layer.fill !== 'transparent') {
      ctx.fillStyle = layer.fill;
      ctx.fill();
    }
    if (layer.strokeWidth > 0 && layer.stroke !== 'transparent') {
      ctx.strokeStyle = layer.stroke;
      ctx.lineWidth = layer.strokeWidth;
      ctx.stroke();
    }
  } else if (layer.shapeKind === 'ellipse') {
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.abs(hw), Math.abs(hh), 0, 0, Math.PI * 2);
    if (layer.fill !== 'transparent') {
      ctx.fillStyle = layer.fill;
      ctx.fill();
    }
    if (layer.strokeWidth > 0 && layer.stroke !== 'transparent') {
      ctx.strokeStyle = layer.stroke;
      ctx.lineWidth = layer.strokeWidth;
      ctx.stroke();
    }
  } else if (layer.shapeKind === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(0, -hh);
    ctx.lineTo(hw, hh);
    ctx.lineTo(-hw, hh);
    ctx.closePath();
    if (layer.fill !== 'transparent') {
      ctx.fillStyle = layer.fill;
      ctx.fill();
    }
    if (layer.strokeWidth > 0 && layer.stroke !== 'transparent') {
      ctx.strokeStyle = layer.stroke;
      ctx.lineWidth = layer.strokeWidth;
      ctx.stroke();
    }
  } else if (layer.shapeKind === 'line') {
    ctx.beginPath();
    ctx.moveTo(-hw, 0);
    ctx.lineTo(hw, 0);
    ctx.strokeStyle = layer.stroke !== 'transparent' ? layer.stroke : layer.fill;
    ctx.lineWidth = Math.max(2, layer.strokeWidth || 4);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawTextLayer(ctx: CanvasRenderingContext2D, layer: TextLayer) {
  const hw = layer.width / 2;
  const hh = layer.height / 2;
  const lines = layer.text.split('\n');
  const linePx = layer.fontSize * layer.lineHeight;

  ctx.save();
  ctx.font = `${layer.fontWeight} ${layer.fontSize}px ${layer.fontFamily}`;
  ctx.fillStyle = layer.color;
  ctx.textBaseline = 'top';
  ctx.textAlign = layer.align;

  let textX = -hw;
  if (layer.align === 'center') textX = 0;
  else if (layer.align === 'right') textX = hw;

  const totalHeight = lines.length * linePx;
  const startY = -Math.min(hh, totalHeight / 2);

  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], textX, startY + i * linePx, layer.width);
  }
  ctx.restore();
}

function drawLayer(ctx: CanvasRenderingContext2D, layer: Layer) {
  if (!layer.visible) return;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
  ctx.globalCompositeOperation =
    layer.blendMode === 'normal' ? 'source-over' : layer.blendMode;

  const cx = layer.x + layer.width / 2;
  const cy = layer.y + layer.height / 2;
  ctx.translate(cx, cy);
  if (layer.rotation !== 0) {
    ctx.rotate((layer.rotation * Math.PI) / 180);
  }
  ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);

  if (layer.type === 'image') {
    const img = getCachedImage(layer.src);
    if (img) {
      if (layer.sourceRect) {
        const sr = layer.sourceRect;
        ctx.drawImage(
          img,
          sr.x,
          sr.y,
          sr.width,
          sr.height,
          -layer.width / 2,
          -layer.height / 2,
          layer.width,
          layer.height
        );
      } else {
        ctx.drawImage(
          img,
          -layer.width / 2,
          -layer.height / 2,
          layer.width,
          layer.height
        );
      }
    }
  } else if (layer.type === 'shape') {
    drawShapeLayer(ctx, layer);
  } else if (layer.type === 'text') {
    drawTextLayer(ctx, layer);
  }

  ctx.restore();
}

export interface RenderOptions {
  skipAdjustments?: boolean;
  baseOnly?: boolean;
  scale?: number;
}

export function renderDocumentToCanvas(
  doc: EditorDocument,
  targetCanvas: HTMLCanvasElement,
  options: RenderOptions = {}
) {
  const scale = options.scale ?? 1;
  const outW = Math.max(1, Math.round(doc.width * scale));
  const outH = Math.max(1, Math.round(doc.height * scale));

  if (targetCanvas.width !== outW) targetCanvas.width = outW;
  if (targetCanvas.height !== outH) targetCanvas.height = outH;

  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  const useFilter = !options.skipAdjustments && hasActiveAdjustments(doc.adjustments);

  // Render into an offscreen buffer if adjustments are active so filter applies cleanly to the composite
  const drawTarget = useFilter ? document.createElement('canvas') : targetCanvas;
  if (useFilter) {
    drawTarget.width = outW;
    drawTarget.height = outH;
  }

  const dctx = drawTarget.getContext('2d');
  if (!dctx) return;

  dctx.clearRect(0, 0, outW, outH);
  dctx.save();
  if (scale !== 1) dctx.scale(scale, scale);

  if (doc.backgroundColor && doc.backgroundColor !== 'transparent') {
    dctx.fillStyle = doc.backgroundColor;
    dctx.fillRect(0, 0, doc.width, doc.height);
  }

  const layersToDraw = options.baseOnly
    ? doc.layers.filter((l) => l.type === 'image' && l.isBase)
    : doc.layers;

  for (const layer of layersToDraw) {
    drawLayer(dctx, layer);
  }
  dctx.restore();

  if (useFilter) {
    ctx.clearRect(0, 0, outW, outH);
    ctx.save();
    ctx.filter = buildFilterString(doc.adjustments);
    ctx.drawImage(drawTarget, 0, 0);
    ctx.restore();
  }
}
