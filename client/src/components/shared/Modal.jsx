import { useEffect, useRef } from "react";

export default function Modal({ label, onDismiss, width = 480, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-label={label} className="modal-content" style={{ maxWidth:width }}
    onCancel={onDismiss} onClick={event => {
      if (event.target !== ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) onDismiss();
    }}>{children}</dialog>;
}
