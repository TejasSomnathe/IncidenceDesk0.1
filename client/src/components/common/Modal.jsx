import { useEffect } from 'react';

const Modal = ({ isOpen, onClose, title, children, size = 'md', showClose = true }) => {
  if (!isOpen) return null;

  const sizes = {
    sm: 'max-width: 400px;',
    md: 'max-width: 560px;',
    lg: 'max-width: 800px;',
    xl: 'max-width: 1000px;',
    full: 'max-width: 95vw;'
  };

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div
      style={{ position: "fixed", inset: "0", zIndex: "1000", display: "flex", alignItems: "center", justifyContent: "center", padding: "var(--spacing-md)", background: "rgba(0, 0, 0, 0.5)", animation: "fadeIn 0.2s ease" }}
      onClick={onClose}
    >
      <div
        style="
          ${sizes[size]}
          width: 100%;
          max-height: 90vh;
          background: var(--color-bg-primary);
          border-radius: var(--radius-lg);
          box-shadow: var(--color-shadow-lg);
          overflow: hidden;
          animation: slideUp 0.2s ease;
        "
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "var(--spacing-md) var(--spacing-lg)", borderBottom: "1px solid var(--color-border-light)" }}>
          <h2 style={{ fontSize: "var(--font-size-lg)", fontWeight: "600", color: "var(--color-text-primary)" }}>{title}</h2>
          {showClose && (
            <button
              onClick={onClose}
              style={{ width: "32px", height: "32px", borderRadius: "var(--radius-md)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-text-muted)", transition: "all var(--transition-fast)" }}
              onMouseEnter={(e) => { e.target.style.background = 'var(--color-bg-tertiary)'; e.target.style.color = 'var(--color-text-primary)'; }}
              onMouseLeave={(e) => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--color-text-muted)'; }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
        <div style={{ padding: "var(--spacing-lg)", overflowY: "auto", maxHeight: "calc(90vh - 72px)" }}>
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;
