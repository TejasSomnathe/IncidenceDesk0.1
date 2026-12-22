import { forwardRef } from 'react';

const Button = forwardRef(({ variant = 'primary', size = 'md', disabled, loading, children, className = '', ...props }, ref) => {
  const baseStyles = `
    display: inline-flex
    align-items: center
    justify-content: center
    gap: var(--spacing-xs)
    font-weight: 500
    border-radius: var(--radius-md)
    transition: all var(--transition-fast)
    white-space: nowrap
  `;

  const variants = {
    primary: `
      background: var(--color-primary)
      color: var(--color-text-inverse)
      border: 1px solid var(--color-primary)
    `,
    secondary: `
      background: var(--color-bg-primary)
      color: var(--color-text-primary)
      border: 1px solid var(--color-border-medium)
    `,
    danger: `
      background: var(--color-danger)
      color: var(--color-text-inverse)
      border: 1px solid var(--color-danger)
    `,
    ghost: `
      background: transparent
      color: var(--color-text-secondary)
      border: 1px solid transparent
    `,
    success: `
      background: var(--color-success)
      color: var(--color-text-inverse)
      border: 1px solid var(--color-success)
    `
  };

  const sizes = {
    sm: 'padding: 6px 12px; font-size: var(--font-size-sm);',
    md: 'padding: 10px 20px; font-size: var(--font-size-base);',
    lg: 'padding: 14px 28px; font-size: var(--font-size-lg);'
  };

  const style = {
    cssText: `${baseStyles} ${variants[variant]} ${sizes[size]} ${disabled ? 'opacity: 0.5; cursor: not-allowed;' : ''} ${className}`
  };

  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      style={style}
      {...props}
    >
      {loading && (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ animation: 'spin 1s linear infinite' }}>
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="31.4 31.4" />
        </svg>
      )}
      {children}
    </button>
  );
});

Button.displayName = 'Button';

export default Button;
