const StatCard = ({ title, value, icon, trend, trendLabel, color = 'primary' }) => {
  const colors = {
    primary: { bg: '#eef2ff', iconBg: '#3730a3', iconColor: '#fff', trendColor: '#166534' },
    success: { bg: '#dcfce7', iconBg: '#166534', iconColor: '#fff', trendColor: '#166534' },
    warning: { bg: '#fef3c7', iconBg: '#b45309', iconColor: '#fff', trendColor: '#b45309' },
    danger: { bg: '#fee2e2', iconBg: '#991b1b', iconColor: '#fff', trendColor: '#991b1b' },
    info: { bg: '#e0f2fe', iconBg: '#0369a1', iconColor: '#fff', trendColor: '#166534' }
  };

  const c = colors[color];

  return (
    <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)", display: "flex", flexDirection: "column", gap: "var(--spacing-sm)", boxShadow: "var(--color-shadow-sm)" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <p style={{ fontSize: "var(--font-size-sm)", fontWeight: "500", color: "var(--color-text-muted)" }}>{title}</p>
          <p style={{ fontSize: "var(--font-size-2xl)", fontWeight: "700", color: "var(--color-text-primary)", marginTop: "var(--spacing-xs)" }}>{value}</p>
        </div>
        <div style="
          width: 48px;
          height: 48px;
          border-radius: var(--radius-md);
          background: ${c.iconBg};
          display: flex;
          align-items: center;
          justify-content: center;
          color: ${c.iconColor};
        ">
          {icon}
        </div>
      </div>
      {trend !== undefined && (
        <div style="
          display: flex;
          align-items: center;
          gap: var(--spacing-xs);
          font-size: var(--font-size-xs);
          font-weight: 500;
          color: ${c.trendColor};
        ">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {trend >= 0 ? <polyline points="23 6 13.5 15.5 8.5 10.5" /> : <polyline points="23 18 13.5 8.5 8.5 13.5" />}
          </svg>
          <span>{Math.abs(trend)}%</span>
          <span style={{ color: "var(--color-text-muted)" }}>{trendLabel}</span>
        </div>
      )}
    </div>
  );
};

export default StatCard;
