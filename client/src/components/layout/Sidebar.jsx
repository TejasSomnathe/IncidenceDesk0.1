import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const navigation = [
  { path: '/dashboard', label: 'Dashboard', icon: DashboardIcon, roles: ['admin', 'manager', 'staff'] },
  { path: '/products', label: 'Products', icon: ProductsIcon, roles: ['admin', 'manager', 'staff'] },
  { path: '/inventory', label: 'Inventory', icon: InventoryIcon, roles: ['admin', 'manager', 'staff'] },
  { path: '/warehouses', label: 'Warehouses', icon: WarehouseIcon, roles: ['admin', 'manager'] },
  { path: '/suppliers', label: 'Suppliers', icon: SupplierIcon, roles: ['admin', 'manager', 'staff'] },
  { path: '/purchase-orders', label: 'Purchase Orders', icon: PurchaseIcon, roles: ['admin', 'manager', 'staff'] },
  { path: '/sales-orders', label: 'Sales Orders', icon: SalesIcon, roles: ['admin', 'manager', 'staff'] },
  { path: '/stock-movements', label: 'Stock Movements', icon: MovementIcon, roles: ['admin', 'manager'] },
  { path: '/users', label: 'Users', icon: UsersIcon, roles: ['admin'] }
];

function DashboardIcon({ className }) {
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>;
}
function ProductsIcon({ className }) {
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>;
}
function InventoryIcon({ className }) {
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96 12 12.01 20.73 6.96"/><path d="M12 22.08V12"/></svg>;
}
function WarehouseIcon({ className }) {
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96 12 12.01 20.73 6.96"/><path d="M12 22.08V12"/></svg>;
}
function SupplierIcon({ className }) {
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
}
function PurchaseIcon({ className }) {
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="9" r="7"/><path d="M21 21l-4.34-4.34"/><path d="M9 16v-8"/><path d="M5 9h8"/></svg>;
}
function SalesIcon({ className }) {
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>;
}
function MovementIcon({ className }) {
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 1 1 2.12 9.36L1 14"/></svg>;
}
function UsersIcon({ className }) {
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
}

const Sidebar = ({ collapsed, onToggle }) => {
  const { user } = useAuth();
  const location = useLocation();

  const filteredNav = navigation.filter(item => !user || item.roles.includes(user.role));

  return (
    <aside
      style="
        width: ${collapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)'}px;
        height: 100vh;
        background: var(--color-bg-sidebar);
        color: var(--color-text-sidebar);
        display: flex;
        flex-direction: column;
        position: fixed;
        left: 0;
        top: 0;
        z-index: 100;
        transition: width var(--transition-normal);
        overflow: hidden;
      "
    >
      <div style={{ height: "var(--header-height)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 var(--spacing-md)", borderBottom: "1px solid var(--color-border-sidebar)" }}>
        {!collapsed && (
          <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-sm)" }}>
            <div style={{ width: "32px", height: "32px", borderRadius: "var(--radius-md)", background: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
                <line x1="12" y1="22.08" x2="12" y2="12"/>
              </svg>
            </div>
            <span style={{ fontSize: "var(--font-size-lg)", fontWeight: "700", color: "var(--color-text-inverse)" }}>StockPilot</span>
          </div>
        )}
        <button
          onClick={onToggle}
          style={{ width: "36px", height: "36px", borderRadius: "var(--radius-md)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-text-sidebar-muted)", background: "transparent", transition: "all var(--transition-fast)" }}
          onMouseEnter={(e) => { e.target.style.background = 'var(--color-border-sidebar)'; e.target.style.color = 'var(--color-text-sidebar)'; }}
          onMouseLeave={(e) => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--color-text-sidebar-muted)'; }}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {collapsed ? <polyline points="9 18 15 12 9 6" /> : <polyline points="15 18 9 12 15 6" />}
          </svg>
        </button>
      </div>

      <nav style={{ flex: "1", padding: "var(--spacing-md) 0", overflowY: "auto" }}>
        <ul style={{ listStyle: "none" }}>
          {filteredNav.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  style={({ isActive: active }) => `
                    display: flex;
                    align-items: center;
                    gap: ${collapsed ? '0' : 'var(--spacing-sm)'};
                    padding: 10px ${collapsed ? 'var(--spacing-md)' : 'var(--spacing-md) var(--spacing-lg)'};
                    color: ${active ? 'var(--color-text-inverse)' : 'var(--color-text-sidebar-muted)'};
                    text-decoration: none;
                    transition: all var(--transition-fast);
                    background: ${active ? 'var(--color-primary)' : 'transparent'};
                    border-left: 3px solid ${active ? 'var(--color-accent)' : 'transparent'};
                    margin-left: -3px;
                    justify-content: ${collapsed ? 'center' : 'flex-start'};
                    white-space: nowrap;
                  `}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="sidebar-icon" style={{ flexShrink: "0", width: "20px", height: "20px" }} />
                  {!collapsed && <span style={{ fontSize: "var(--font-size-sm)", fontWeight: "500" }}>{item.label}</span>}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div style={{ padding: "var(--spacing-md)", borderTop: "1px solid var(--color-border-sidebar)" }}>
        {!collapsed && (
          <button
            onClick={() => {}}
            style={{ width: "100%", display: "flex", alignItems: "center", gap: "var(--spacing-sm)", padding: "10px var(--spacing-md)", borderRadius: "var(--radius-md)", background: "transparent", color: "var(--color-text-sidebar-muted)", fontSize: "var(--font-size-sm)", fontWeight: "500", transition: "all var(--transition-fast)" }}
            onMouseEnter={(e) => { e.target.style.background = 'var(--color-border-sidebar)'; e.target.style.color = 'var(--color-text-sidebar)'; }}
            onMouseLeave={(e) => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--color-text-sidebar-muted)'; }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            <span>Logout</span>
          </button>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
