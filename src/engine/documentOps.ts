import type { CropRect, EditorDocument, Layer } from '../types/editor';

export function applyCropToDocument(
  doc: EditorDocument,
  crop: CropRect
): EditorDocument {
  const cx = Math.round(crop.x);
  const cy = Math.round(crop.y);
  const width = Math.max(16, Math.round(crop.width));
  const height = Math.max(16, Math.round(crop.height));

  const nextLayers: Layer[] = [];
  for (const layer of doc.layers) {
    if (layer.type === 'image' && layer.rotation === 0 && layer.width > 0 && layer.height > 0) {
      const ix1 = Math.max(layer.x, cx);
      const iy1 = Math.max(layer.y, cy);
      const ix2 = Math.min(layer.x + layer.width, cx + width);
      const iy2 = Math.min(layer.y + layer.height, cy + height);

      if (ix2 <= ix1 || iy2 <= iy1) {
        continue;
      }

      const sr = layer.sourceRect ?? {
        x: 0,
        y: 0,
        width: layer.naturalWidth,
        height: layer.naturalHeight,
      };

      const u1 = (ix1 - layer.x) / layer.width;
      const u2 = (ix2 - layer.x) / layer.width;
      const v1 = (iy1 - layer.y) / layer.height;
      const v2 = (iy2 - layer.y) / layer.height;

      const su1 = layer.flipX ? 1 - u2 : u1;
      const su2 = layer.flipX ? 1 - u1 : u2;
      const sv1 = layer.flipY ? 1 - v2 : v1;
      const sv2 = layer.flipY ? 1 - v1 : v2;

      nextLayers.push({
        ...layer,
        x: Math.round(ix1 - cx),
        y: Math.round(iy1 - cy),
        width: Math.max(1, Math.round(ix2 - ix1)),
        height: Math.max(1, Math.round(iy2 - iy1)),
        sourceRect: {
          x: sr.x + su1 * sr.width,
          y: sr.y + sv1 * sr.height,
          width: Math.max(1, (su2 - su1) * sr.width),
          height: Math.max(1, (sv2 - sv1) * sr.height),
        },
      });
    } else {
      nextLayers.push({
        ...layer,
        x: Math.round(layer.x - cx),
        y: Math.round(layer.y - cy),
      });
    }
  }

  return {
    ...doc,
    width,
    height,
    layers: nextLayers,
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
