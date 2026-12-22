const EmptyState = ({ icon, title, description, action }) => {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "var(--spacing-xl)", textAlign: "center", color: "var(--color-text-muted)" }}>
      <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "var(--color-bg-tertiary)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "var(--spacing-md)", color: "var(--color-text-muted)" }}>
        {icon}
      </div>
      <h3 style={{ fontSize: "var(--font-size-lg)", fontWeight: "600", color: "var(--color-text-primary)", marginBottom: "var(--spacing-xs)" }}>
        {title}
      </h3>
      <p style={{ fontSize: "var(--font-size-base)", maxWidth: "300px", lineHeight: "1.6" }}>
        {description}
      </p>
      {action && (
        <div style={{ marginTop: "var(--spacing-lg)" }}>
          {action}
        </div>
      )}
    </div>
  );
};

export default EmptyState;
