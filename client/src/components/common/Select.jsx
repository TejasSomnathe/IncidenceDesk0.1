import { forwardRef } from 'react';

const Select = forwardRef(({ label, error, options = [], className = '', id, ...props }, ref) => {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="form-field" style={className}>
      {label && (
        <label htmlFor={selectId} style={{ display: "block", marginBottom: "var(--spacing-xs)", fontSize: "var(--font-size-sm)", fontWeight: "500", color: "var(--color-text-primary)" }}>
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        style="
          width: 100%;
          padding: 10px 12px;
          font-size: var(--font-size-base);
          border: 1px solid ${error ? 'var(--color-danger)' : 'var(--color-border-medium)'};
          border-radius: var(--radius-md);
          background: var(--color-bg-primary);
          color: var(--color-text-primary);
          cursor: pointer;
        "
        {...props}
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p style={{ marginTop: "var(--spacing-xs)", fontSize: "var(--font-size-xs)", color: "var(--color-danger)" }}>{error}</p>}
    </div>
  );
});

Select.displayName = 'Select';

export default Select;
