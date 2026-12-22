import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "var(--spacing-lg)", textAlign: "center", background: "var(--color-bg-secondary)" }}>
      <div style={{ width: "120px", height: "120px", borderRadius: "50%", background: "var(--color-bg-tertiary)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "var(--spacing-lg)" }}>
        <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="1.5">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
      </div>
      <h1 style={{ fontSize: "var(--font-size-3xl)", fontWeight: "700", color: "var(--color-text-primary)", marginBottom: "var(--spacing-sm)" }}>404</h1>
      <h2 style={{ fontSize: "var(--font-size-xl)", fontWeight: "600", color: "var(--color-text-secondary)", marginBottom: "var(--spacing-md)" }}>Page Not Found</h2>
      <p style={{ color: "var(--color-text-muted)", maxWidth: "400px", marginBottom: "var(--spacing-xl)" }}>
        The page you're looking for doesn't exist or has been moved. Please check the URL or navigate back to the dashboard.
      </p>
      <Link to="/dashboard" style={{ display: "inline-flex", alignItems: "center", gap: "var(--spacing-sm)", padding: "12px 24px", background: "var(--color-primary)", color: "white", borderRadius: "var(--radius-md)", fontWeight: "500", textDecoration: "none", transition: "all var(--transition-fast)" }}
        onMouseEnter={(e) => e.target.style.background = 'var(--color-primary-dark)'}
        onMouseLeave={(e) => e.target.style.background = 'var(--color-primary)'}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
        Go to Dashboard
      </Link>
    </div>
  );
};

export default NotFound;
