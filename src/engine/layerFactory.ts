import type {
  ImageLayer,
  ShapeKind,
  ShapeLayer,
  TextLayer,
} from '../types/editor';
import { createId } from '../state/presets';

export function createTextLayer(
  canvasWidth: number,
  canvasHeight: number,
  text = 'Double-click to edit'
): TextLayer {
  const width = Math.min(420, Math.round(canvasWidth * 0.6));
  const height = 84;
  return {
    id: createId('txt'),
    name: text.slice(0, 22) || 'Text Layer',
    type: 'text',
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'normal',
    x: Math.round((canvasWidth - width) / 2),
    y: Math.round((canvasHeight - height) / 2),
    width,
    height,
    rotation: 0,
    flipX: false,
    flipY: false,
    text,
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 44,
    fontWeight: 700,
    color: '#ffffff',
    align: 'center',
    lineHeight: 1.2,
  };
}

export function createShapeLayer(
  canvasWidth: number,
  canvasHeight: number,
  shapeKind: ShapeKind = 'rect'
): ShapeLayer {
  const size = Math.min(240, Math.round(Math.min(canvasWidth, canvasHeight) * 0.32));
  const width = shapeKind === 'line' ? Math.round(size * 1.4) : size;
  const height = shapeKind === 'line' ? 24 : size;
  const labelMap: Record<ShapeKind, string> = {
    rect: 'Rectangle',
    ellipse: 'Ellipse',
    triangle: 'Triangle',
    line: 'Line',
  };
  return {
    id: createId('shp'),
    name: labelMap[shapeKind],
    type: 'shape',
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'normal',
    x: Math.round((canvasWidth - width) / 2),
    y: Math.round((canvasHeight - height) / 2),
    width,
    height,
    rotation: 0,
    flipX: false,
    flipY: false,
    shapeKind,
    fill: shapeKind === 'line' ? 'transparent' : '#3b82f6',
    stroke: shapeKind === 'line' ? '#3b82f6' : '#ffffff',
    strokeWidth: shapeKind === 'line' ? 6 : 0,
    cornerRadius: shapeKind === 'rect' ? 16 : 0,
  };
}

export function createImageLayer(
  src: string,
  naturalWidth: number,
  naturalHeight: number,
  canvasWidth: number,
  canvasHeight: number,
  name = 'Image Layer',
  isBase = false
): ImageLayer {
  let width = naturalWidth;
  let height = naturalHeight;
  if (!isBase) {
    const maxW = canvasWidth * 0.7;
    const maxH = canvasHeight * 0.7;
    const ratio = Math.min(1, maxW / naturalWidth, maxH / naturalHeight);
    width = Math.round(naturalWidth * ratio);
    height = Math.round(naturalHeight * ratio);
  }
  return {
    id: createId('img'),
    name,
    type: 'image',
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'normal',
    x: isBase ? 0 : Math.round((canvasWidth - width) / 2),
    y: isBase ? 0 : Math.round((canvasHeight - height) / 2),
    width,
    height,
    rotation: 0,
    flipX: false,
    flipY: false,
    src,
    naturalWidth,
    naturalHeight,
    isBase,
  };
}
