const ErrorMessage = ({ message, onDismiss }) => {
  if (!message) return null;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-sm)", padding: "var(--spacing-md)", background: "#fff5f5", border: "1px solid #fc8181", borderRadius: "var(--radius-md)", color: "var(--color-danger)", fontSize: "var(--font-size-sm)" }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" flex-shrink="0">
        <circle cx="12" cy="12" r="10" />
        <line x1="15" y1="9" x2="9" y2="15" />
        <line x1="9" y1="9" x2="15" y2="15" />
      </svg>
      <span style={{ flex: "1" }}>{message}</span>
      {onDismiss && (
        <button
          onClick={onDismiss}
          style={{ width: "24px", height: "24px", borderRadius: "var(--radius-sm)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-danger)", transition: "background var(--transition-fast)" }}
          onMouseEnter={(e) => e.target.style.background = 'rgba(197, 48, 48, 0.1)'}
          onMouseLeave={(e) => e.target.style.background = 'transparent'}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default ErrorMessage;
