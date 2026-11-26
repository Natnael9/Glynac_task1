import React from 'react';
import type { HistoryEntry } from '../types/editor';
import { History } from 'lucide-react';

interface HistoryPanelProps {
  entries: HistoryEntry[];
  currentIndex: number;
  onJumpTo: (index: number) => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  entries,
  currentIndex,
  onJumpTo,
}) => {
  return (
    <div className="panel-section">
      <div className="section-header">
        <span className="section-title">History ({entries.length})</span>
      </div>
      <ul className="history-list" aria-label="Edit history">
        {entries.map((entry, idx) => {
          const isCurrent = idx === currentIndex;
          const isFuture = idx > currentIndex;
          return (
            <li key={entry.id}>
              <button
                type="button"
                className={`history-item ${isCurrent ? 'is-current' : ''} ${
                  isFuture ? 'is-future' : ''
                }`}
                onClick={() => onJumpTo(idx)}
              >
                <History size={13} />
                <span className="history-label">{entry.label}</span>
                <span className="tabular-nums history-time">
                  {new Date(entry.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
