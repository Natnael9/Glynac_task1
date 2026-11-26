import type { Adjustments, BlendMode, EditorDocument } from '../types/editor';

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  blur: 0,
  preset: 'Original',
};

export interface AdjustmentPreset {
  name: string;
  values: Omit<Adjustments, 'preset'>;
}

export const ADJUSTMENT_PRESETS: AdjustmentPreset[] = [
  { name: 'Original', values: { brightness: 0, contrast: 0, saturation: 0, blur: 0 } },
  { name: 'Vivid', values: { brightness: 8, contrast: 18, saturation: 35, blur: 0 } },
  { name: 'Monochrome', values: { brightness: 4, contrast: 22, saturation: -100, blur: 0 } },
  { name: 'Warm Film', values: { brightness: 6, contrast: -8, saturation: 18, blur: 0 } },
  { name: 'Cool Crisp', values: { brightness: 5, contrast: 16, saturation: -14, blur: 0 } },
  { name: 'High Contrast', values: { brightness: -4, contrast: 45, saturation: 10, blur: 0 } },
  { name: 'Faded Matte', values: { brightness: 14, contrast: -24, saturation: -18, blur: 0 } },
  { name: 'Soft Glow', values: { brightness: 12, contrast: -10, saturation: 12, blur: 2 } },
];

export interface AspectPreset {
  id: string;
  label: string;
  ratio: number | null; // width / height, null = free
}

export const ASPECT_PRESETS: AspectPreset[] = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '3:2', label: '3:2', ratio: 3 / 2 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
];

export const BLEND_MODES: { value: BlendMode; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'color-dodge', label: 'Color Dodge' },
  { value: 'soft-light', label: 'Soft Light' },
];

export const FONT_FAMILIES = [
  'Inter, system-ui, sans-serif',
  'Georgia, serif',
  'ui-monospace, SFMono-Regular, Menlo, monospace',
  'Trebuchet MS, sans-serif',
  'Impact, Haettenschweiler, sans-serif',
];

export function createId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function createEmptyDocument(
  width = 1280,
  height = 800,
  name = 'Untitled Design'
): EditorDocument {
  const now = Date.now();
  return {
    id: createId('proj'),
    name,
    width,
    height,
    backgroundColor: '#ffffff',
    layers: [],
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    createdAt: now,
    updatedAt: now,
  };
}
