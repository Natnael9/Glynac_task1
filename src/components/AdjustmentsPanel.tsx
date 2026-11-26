import React from 'react';
import type { Adjustments } from '../types/editor';
import { ADJUSTMENT_PRESETS, DEFAULT_ADJUSTMENTS } from '../state/presets';
import { RotateCcw } from 'lucide-react';

interface AdjustmentsPanelProps {
  adjustments: Adjustments;
  onLiveChange: (next: Adjustments) => void;
  onCommitChange: (next: Adjustments, label: string) => void;
}

export const AdjustmentsPanel: React.FC<AdjustmentsPanelProps> = ({
  adjustments,
  onLiveChange,
  onCommitChange,
}) => {
  const sliders: {
    key: keyof Omit<Adjustments, 'preset'>;
    label: string;
    min: number;
    max: number;
    unit?: string;
  }[] = [
    { key: 'brightness', label: 'Brightness', min: -100, max: 100 },
    { key: 'contrast', label: 'Contrast', min: -100, max: 100 },
    { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
    { key: 'blur', label: 'Blur', min: 0, max: 30, unit: 'px' },
  ];

  return (
    <div className="panel-section">
      <div className="section-header">
        <span className="section-title">Presets</span>
        <button
          type="button"
          className="btn-ghost-sm"
          onClick={() =>
            onCommitChange({ ...DEFAULT_ADJUSTMENTS }, 'Reset Adjustments')
          }
        >
          <RotateCcw size={12} />
          Reset
        </button>
      </div>

      <div className="presets-grid">
        {ADJUSTMENT_PRESETS.map((preset) => {
          const active = adjustments.preset === preset.name;
          return (
            <button
              key={preset.name}
              type="button"
              className={`preset-chip ${active ? 'is-active' : ''}`}
              onClick={() =>
                onCommitChange(
                  { ...preset.values, preset: preset.name },
                  `Preset: ${preset.name}`
                )
              }
            >
              {preset.name}
            </button>
          );
        })}
      </div>

      <div className="sliders-stack">
        {sliders.map((s) => {
          const val = adjustments[s.key];
          return (
            <div key={s.key} className="slider-field">
              <div className="slider-field-head">
                <label htmlFor={`adj-${s.key}`}>{s.label}</label>
                <span className="tabular-nums slider-val">
                  {val > 0 && s.min < 0 ? `+${val}` : val}
                  {s.unit ?? ''}
                </span>
              </div>
              <input
                id={`adj-${s.key}`}
                type="range"
                min={s.min}
                max={s.max}
                value={val}
                onChange={(e) =>
                  onLiveChange({
                    ...adjustments,
                    preset: 'Custom',
                    [s.key]: Number(e.target.value),
                  })
                }
                onPointerUp={(e) =>
                  onCommitChange(
                    {
                      ...adjustments,
                      preset: 'Custom',
                      [s.key]: Number((e.target as HTMLInputElement).value),
                    },
                    `Adjust ${s.label}`
                  )
                }
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
