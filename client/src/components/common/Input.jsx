import { forwardRef } from 'react';

const Input = forwardRef(({ label, error, helperText, className = '', id, ...props }, ref) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="form-field" style={className}>
      {label && (
        <label htmlFor={inputId} style={{ display: "block", marginBottom: "var(--spacing-xs)", fontSize: "var(--font-size-sm)", fontWeight: "500", color: "var(--color-text-primary)" }}>
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        style="
          width: 100%;
          padding: 10px 12px;
          font-size: var(--font-size-base);
          border: 1px solid ${error ? 'var(--color-danger)' : 'var(--color-border-medium)'};
          border-radius: var(--radius-md);
          background: var(--color-bg-primary);
          color: var(--color-text-primary);
          transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
        "
        onFocus={(e) => {
          e.target.style.borderColor = error ? 'var(--color-danger)' : 'var(--color-accent)';
          e.target.style.boxShadow = error ? '0 0 0 3px rgba(197, 48, 48, 0.1)' : '0 0 0 3px rgba(49, 130, 206, 0.1)';
        }}
        onBlur={(e) => {
          e.target.style.borderColor = error ? 'var(--color-danger)' : 'var(--color-border-medium)';
          e.target.style.boxShadow = 'none';
        }}
        {...props}
      />
      {error && <p style={{ marginTop: "var(--spacing-xs)", fontSize: "var(--font-size-xs)", color: "var(--color-danger)" }}>{error}</p>}
      {helperText && !error && <p style={{ marginTop: "var(--spacing-xs)", fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)" }}>{helperText}</p>}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
