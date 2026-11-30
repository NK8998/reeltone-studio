'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from './button';

export function Dialog({ open, onClose, title, description, children, footer }: {
  open: boolean; onClose: () => void; title: string; description?: string; children?: ReactNode; footer?: ReactNode;
}) {
  const element = useRef<HTMLDialogElement>(null);
  const label = useId();
  const details = useId();
  useEffect(() => {
    const dialog = element.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);
  return <dialog ref={element} className="dialog" aria-labelledby={label} aria-describedby={description ? details : undefined}
    onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="dialog-heading"><h2 id={label}>{title}</h2>
      <Button variant="quiet" className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></Button>
    </div>
    {description && <p id={details} className="dialog-description">{description}</p>}
    {children && <div className="dialog-body">{children}</div>}
    {footer && <div className="dialog-footer">{footer}</div>}
  </dialog>;
}
