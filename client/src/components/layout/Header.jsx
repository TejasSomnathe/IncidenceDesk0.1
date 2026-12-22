import { useAuth } from '../../context/AuthContext';
import { formatRelativeTime } from '../../utils/formatDate';

const Header = ({ onMenuClick }) => {
  const { user } = useAuth();

  return (
    <header style={{ height: "var(--header-height)", background: "var(--color-bg-primary)", borderBottom: "1px solid var(--color-border-light)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 var(--spacing-lg)", position: "sticky", top: "0", zIndex: "50" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-lg)" }}>
        <button
          onClick={onMenuClick}
          style={{ width: "40px", height: "40px", borderRadius: "var(--radius-md)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-text-secondary)", background: "transparent", transition: "all var(--transition-fast)" }}
          onMouseEnter={(e) => { e.target.style.background = 'var(--color-bg-tertiary)'; e.target.style.color = 'var(--color-text-primary)'; }}
          onMouseLeave={(e) => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--color-text-secondary)'; }}
          aria-label="Toggle menu"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <div>
          <h1 style={{ fontSize: "var(--font-size-xl)", fontWeight: "700", color: "var(--color-text-primary)" }}>StockPilot</h1>
          <p style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)" }}>Inventory & Order Management</p>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-md)" }}>
        <div style={{ textAlign: "right", display: "none" }} className="user-info-desktop">
          <p style={{ fontSize: "var(--font-size-sm)", fontWeight: "500", color: "var(--color-text-primary)" }}>{user?.name}</p>
          <p style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)", textTransform: "capitalize" }}>{user?.role}</p>
        </div>
        <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "var(--color-primary)", color: "var(--color-text-inverse)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "600", fontSize: "var(--font-size-sm)" }}>
          {user?.name?.charAt(0).toUpperCase()}
        </div>
      </div>
    </header>
  );
};

export default Header;
