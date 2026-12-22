import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ title, children, onClose, className = '', pending = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return <dialog ref={ref} aria-labelledby="dialog-title" className={className}
    onCancel={event => {
      event.preventDefault();
      if (!pending) onClose();
    }}
    onClick={event => {
      if (event.target === ref.current && !pending) onClose();
    }}>
    <div className="dialog-body">
      <div className="dialog-header">
        <h2 id="dialog-title">{title}</h2>
        <button type="button" className="icon-button" aria-label="Close" disabled={pending} onClick={onClose}><X /></button>
      </div>
      {children}
    </div>
  </dialog>;
}
