import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  onClose: () => void;
}

/** Native <dialog> gives focus containment and Escape handling. */
export function Dialog({ open, title, children, confirmLabel, cancelLabel = 'Cancel', onConfirm, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal?.();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby="dlg-title" onClose={onClose} onCancel={onClose}>
      <h2 id="dlg-title" style={{ marginTop: 0 }}>{title}</h2>
      {children}
      <div className="row" style={{ marginTop: '1rem' }}>
        <button type="button" onClick={onClose}>{onConfirm ? cancelLabel : 'Close'}</button>
        {onConfirm && <button type="button" className="primary" onClick={onConfirm}>{confirmLabel ?? 'Continue'}</button>}
      </div>
    </dialog>
  );
}
