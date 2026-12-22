const StatusBadge = ({ status, size = 'md' }) => {
  const statusConfig = {
    // Order statuses
    DRAFT: { label: 'Draft', bg: 'var(--color-bg-tertiary)', color: 'var(--color-text-muted)', border: 'var(--color-border-medium)' },
    ORDERED: { label: 'Ordered', bg: '#e0f2fe', color: '#0369a1', border: '#bae6fd' },
    PARTIALLY_RECEIVED: { label: 'Partial', bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
    RECEIVED: { label: 'Received', bg: '#dcfce7', color: '#166534', border: '#86efac' },
    CANCELLED: { label: 'Cancelled', bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
    CONFIRMED: { label: 'Confirmed', bg: '#e0e7ff', color: '#3730a3', border: '#c7d2fe' },
    FULFILLED: { label: 'Fulfilled', bg: '#dcfce7', color: '#166534', border: '#86efac' },

    // User/warehouse/product statuses
    active: { label: 'Active', bg: '#dcfce7', color: '#166534', border: '#86efac' },
    inactive: { label: 'Inactive', bg: '#f3f4f6', color: '#6b7280', border: '#d1d5db' },

    // Stock statuses
    OK: { label: 'OK', bg: '#dcfce7', color: '#166534', border: '#86efac' },
    LOW_STOCK: { label: 'Low Stock', bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
    OUT_OF_STOCK: { label: 'Out of Stock', bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },

    // Movement types
    PURCHASE_RECEIPT: { label: 'Purchase Receipt', bg: '#dcfce7', color: '#166534', border: '#86efac' },
    ORDER_RESERVATION: { label: 'Reservation', bg: '#e0e7ff', color: '#3730a3', border: '#c7d2fe' },
    ORDER_RELEASE: { label: 'Release', bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
    ORDER_FULFILLMENT: { label: 'Fulfillment', bg: '#dcfce7', color: '#166534', border: '#86efac' },
    ADJUSTMENT_IN: { label: 'Adjustment In', bg: '#dcfce7', color: '#166534', border: '#86efac' },
    ADJUSTMENT_OUT: { label: 'Adjustment Out', bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' }
  };

  const config = statusConfig[status] || { label: status, bg: 'var(--color-bg-tertiary)', color: 'var(--color-text-muted)', border: 'var(--color-border-medium)' };

  const sizes = {
    sm: 'padding: 2px 8px; font-size: var(--font-size-xs);',
    md: 'padding: 4px 10px; font-size: var(--font-size-sm);',
    lg: 'padding: 6px 14px; font-size: var(--font-size-base);'
  };

  return (
    <span
      style="
        display: inline-flex;
        align-items: center;
        ${sizes[size]}
        border-radius: var(--radius-sm);
        font-weight: 500;
        background: ${config.bg};
        color: ${config.color};
        border: 1px solid ${config.border};
        white-space: nowrap;
      "
    >
      {config.label}
    </span>
  );
};

export default StatusBadge;
