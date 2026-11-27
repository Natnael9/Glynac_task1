export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'soft-light';

export type ToolId = 'select' | 'pan' | 'crop' | 'text' | 'shape' | 'adjust';

export type ShapeKind = 'rect' | 'ellipse' | 'triangle' | 'line';

export type ThemeMode = 'dark' | 'light';

export type ExportFormat = 'png' | 'jpeg' | 'webp';

export interface Adjustments {
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  blur: number; // 0 to 30 (px)
  preset: string;
}

export interface LayerBase {
  id: string;
  name: string;
  type: 'image' | 'text' | 'shape';
  visible: boolean;
  locked: boolean;
  opacity: number; // 0 to 1
  blendMode: BlendMode;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
  flipX: boolean;
  flipY: boolean;
}

export interface ImageLayer extends LayerBase {
  type: 'image';
  src: string;
  naturalWidth: number;
  naturalHeight: number;
  sourceRect?: CropRect;
  isBase?: boolean;
}

export interface TextLayer extends LayerBase {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  align: 'left' | 'center' | 'right';
  lineHeight: number;
}

export interface ShapeLayer extends LayerBase {
  type: 'shape';
  shapeKind: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  cornerRadius: number;
}

export type Layer = ImageLayer | TextLayer | ShapeLayer;

export interface EditorDocument {
  id: string;
  name: string;
  width: number;
  height: number;
  backgroundColor: string; // hex or 'transparent'
  layers: Layer[];
  adjustments: Adjustments;
  createdAt: number;
  updatedAt: number;
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface HistoryEntry {
  id: string;
  label: string;
  timestamp: number;
  document: EditorDocument;
}

export interface SavedProjectMeta {
  id: string;
  name: string;
  width: number;
  height: number;
  thumbnail: string;
  updatedAt: number;
  layerCount: number;
}
