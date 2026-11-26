import type { CropRect, EditorDocument, Layer } from '../types/editor';

export function applyCropToDocument(
  doc: EditorDocument,
  crop: CropRect
): EditorDocument {
  const x = Math.round(crop.x);
  const y = Math.round(crop.y);
  const width = Math.max(16, Math.round(crop.width));
  const height = Math.max(16, Math.round(crop.height));

  return {
    ...doc,
    width,
    height,
    layers: doc.layers.map((layer) => ({
      ...layer,
      x: Math.round(layer.x - x),
      y: Math.round(layer.y - y),
    })),
  };
}

export function rotateDocument90(
  doc: EditorDocument,
  direction: 'cw' | 'ccw'
): EditorDocument {
  const newW = doc.height;
  const newH = doc.width;

  const rotateLayer = (layer: Layer): Layer => {
    const cx = layer.x + layer.width / 2;
    const cy = layer.y + layer.height / 2;

    const ncx = direction === 'cw' ? doc.height - cy : cy;
    const ncy = direction === 'cw' ? cx : doc.width - cx;
    const delta = direction === 'cw' ? 90 : -90;

    return {
      ...layer,
      x: Math.round(ncx - layer.width / 2),
      y: Math.round(ncy - layer.height / 2),
      rotation: (layer.rotation + delta + 360) % 360,
    };
  };

  return {
    ...doc,
    width: newW,
    height: newH,
    layers: doc.layers.map(rotateLayer),
  };
}

export function flipDocument(
  doc: EditorDocument,
  axis: 'x' | 'y'
): EditorDocument {
  const flipLayer = (layer: Layer): Layer => {
    if (axis === 'x') {
      return {
        ...layer,
        x: Math.round(doc.width - (layer.x + layer.width)),
        flipX: !layer.flipX,
        rotation: (360 - layer.rotation) % 360,
      };
    }
    return {
      ...layer,
      y: Math.round(doc.height - (layer.y + layer.height)),
      flipY: !layer.flipY,
      rotation: (360 - layer.rotation) % 360,
    };
  };

  return {
    ...doc,
    layers: doc.layers.map(flipLayer),
  };
}

export function resizeDocument(
  doc: EditorDocument,
  newWidth: number,
  newHeight: number
): EditorDocument {
  const targetW = Math.max(16, Math.round(newWidth));
  const targetH = Math.max(16, Math.round(newHeight));
  const sx = targetW / doc.width;
  const sy = targetH / doc.height;

  const scaleLayer = (layer: Layer): Layer => {
    const base: Layer = {
      ...layer,
      x: Math.round(layer.x * sx),
      y: Math.round(layer.y * sy),
      width: Math.max(8, Math.round(layer.width * sx)),
      height: Math.max(8, Math.round(layer.height * sy)),
    };
    if (base.type === 'text') {
      return {
        ...base,
        fontSize: Math.max(8, Math.round(base.fontSize * Math.min(sx, sy))),
      };
    }
    return base;
  };

  return {
    ...doc,
    width: targetW,
    height: targetH,
    layers: doc.layers.map(scaleLayer),
  };
}
