import { useEffect } from 'react';

const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message, confirmText = 'Confirm', cancelText = 'Cancel', variant = 'danger', loading }) => {
  if (!isOpen) return null;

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

  const variants = {
    danger: { bg: 'var(--color-danger)', hover: '#b91c1c' },
    warning: { bg: 'var(--color-warning)', hover: '#b7791f' },
    primary: { bg: 'var(--color-primary)', hover: 'var(--color-primary-dark)' }
  };

  const colors = variants[variant];

  return (
    <div
      style={{ position: "fixed", inset: "0", zIndex: "1000", display: "flex", alignItems: "center", justifyContent: "center", padding: "var(--spacing-md)", background: "rgba(0, 0, 0, 0.5)", animation: "fadeIn 0.2s ease" }}
      onClick={onClose}
    >
      <div
        style={{ maxWidth: "400px", width: "100%", background: "var(--color-bg-primary)", borderRadius: "var(--radius-lg)", boxShadow: "var(--color-shadow-lg)", animation: "slideUp 0.2s ease" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: "var(--spacing-lg)", textAlign: "center" }}>
          <h3 style={{ fontSize: "var(--font-size-lg)", fontWeight: "600", color: "var(--color-text-primary)", marginBottom: "var(--spacing-sm)" }}>{title}</h3>
          <p style={{ fontSize: "var(--font-size-base)", color: "var(--color-text-secondary)", lineHeight: "1.6" }}>{message}</p>
        </div>
        <div style={{ display: "flex", gap: "var(--spacing-sm)", padding: "var(--spacing-md) var(--spacing-lg)", borderTop: "1px solid var(--color-border-light)" }}>
          <button
            onClick={onClose}
            disabled={loading}
            style={{ flex: "1", padding: "10px 20px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-md)", background: "var(--color-bg-primary)", color: "var(--color-text-primary)", fontWeight: "500", transition: "all var(--transition-fast)" }}
            onMouseEnter={(e) => { if (!e.target.disabled) e.target.style.background = 'var(--color-bg-tertiary)'; }}
            onMouseLeave={(e) => { if (!e.target.disabled) e.target.style.background = 'var(--color-bg-primary)'; }}
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            style="
              flex: 1;
              padding: 10px 20px;
              border: 1px solid ${colors.bg};
              border-radius: var(--radius-md);
              background: ${colors.bg};
              color: var(--color-text-inverse);
              font-weight: 500;
              transition: all var(--transition-fast);
            "
            onMouseEnter={(e) => { if (!e.target.disabled) e.target.style.background = colors.hover; e.target.style.borderColor = colors.hover; }}
            onMouseLeave={(e) => { if (!e.target.disabled) e.target.style.background = colors.bg; e.target.style.borderColor = colors.bg; }}
          >
            {loading ? 'Processing...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
