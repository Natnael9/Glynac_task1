import { useCallback, useState } from 'react';
import type { EditorDocument, HistoryEntry } from '../types/editor';
import { createId } from './presets';

interface HistoryState {
  entries: HistoryEntry[];
  index: number;
}

function cloneDocument(doc: EditorDocument): EditorDocument {
  return structuredClone(doc);
}

export function useHistory(initialDoc: EditorDocument, initialLabel = 'New Project') {
  const [history, setHistory] = useState<HistoryState>(() => ({
    entries: [
      {
        id: createId('hist'),
        label: initialLabel,
        timestamp: Date.now(),
        document: cloneDocument(initialDoc),
      },
    ],
    index: 0,
  }));

  const present = history.entries[history.index].document;
  const canUndo = history.index > 0;
  const canRedo = history.index < history.entries.length - 1;

  const push = useCallback((nextDoc: EditorDocument, label: string) => {
    setHistory((prev) => {
      const sliced = prev.entries.slice(0, prev.index + 1);
      const entry: HistoryEntry = {
        id: createId('hist'),
        label,
        timestamp: Date.now(),
        document: cloneDocument({ ...nextDoc, updatedAt: Date.now() }),
      };
      return {
        entries: [...sliced, entry],
        index: sliced.length,
      };
    });
  }, []);

  const undo = useCallback(() => {
    setHistory((prev) => {
      if (prev.index <= 0) return prev;
      return { ...prev, index: prev.index - 1 };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((prev) => {
      if (prev.index >= prev.entries.length - 1) return prev;
      return { ...prev, index: prev.index + 1 };
    });
  }, []);

  const jumpTo = useCallback((targetIndex: number) => {
    setHistory((prev) => {
      if (targetIndex < 0 || targetIndex >= prev.entries.length) return prev;
      return { ...prev, index: targetIndex };
    });
  }, []);

  const reset = useCallback((doc: EditorDocument, label = 'Open Project') => {
    setHistory({
      entries: [
        {
          id: createId('hist'),
          label,
          timestamp: Date.now(),
          document: cloneDocument(doc),
        },
      ],
      index: 0,
    });
  }, []);

  return {
    present,
    entries: history.entries,
    index: history.index,
    canUndo,
    canRedo,
    push,
    undo,
    redo,
    jumpTo,
    reset,
  };
}
