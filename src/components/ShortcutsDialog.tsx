import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: 'V', action: 'Select / Transform tool' },
  { keys: 'H / Space + Drag', action: 'Pan canvas' },
  { keys: 'C', action: 'Crop & Resize tool' },
  { keys: 'T', action: 'Add Text layer' },
  { keys: 'R', action: 'Add Shape layer' },
  { keys: 'A', action: 'Adjustments panel' },
  { keys: 'Ctrl / ⌘ + Z', action: 'Undo' },
  { keys: 'Ctrl / ⌘ + Shift + Z', action: 'Redo' },
  { keys: 'Ctrl / ⌘ + S', action: 'Save project to IndexedDB' },
  { keys: 'Ctrl / ⌘ + E', action: 'Export image' },
  { keys: '0', action: 'Fit canvas to screen' },
  { keys: '1', action: 'Zoom to 100%' },
  { keys: '+ / -', action: 'Zoom in / out' },
  { keys: '\\', action: 'Toggle Before / After compare' },
  { keys: 'Delete / Backspace', action: 'Delete selected layer' },
  { keys: '?', action: 'Toggle this shortcuts sheet' },
];

export const ShortcutsDialog: React.FC<ShortcutsDialogProps> = ({
  open,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="studio-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-header">
        <h2>Keyboard Shortcuts</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>
      </div>
      <div className="shortcuts-list">
        {SHORTCUTS.map((s) => (
          <div key={s.keys} className="shortcut-row">
            <span className="shortcut-action">{s.action}</span>
            <kbd className="shortcut-kbd">{s.keys}</kbd>
          </div>
        ))}
      </div>
    </dialog>
  );
};
