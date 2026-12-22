import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

const AppLayout = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setMobileSidebarOpen(!mobileSidebarOpen);
    } else {
      setSidebarCollapsed(!sidebarCollapsed);
    }
  };

  const closeMobileSidebar = () => {
    setMobileSidebarOpen(false);
  };

  const isMobile = window.innerWidth < 1024;

  return (
    <div style={{ minHeight: "100vh", display: "flex" }}>
      <Sidebar
        collapsed={sidebarCollapsed || isMobile}
        onToggle={toggleSidebar}
      />

      <div
        style="
          flex: 1;
          margin-left: ${isMobile ? (mobileSidebarOpen ? 'var(--sidebar-width)' : '0') : (sidebarCollapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)')}px;
          min-height: 100vh;
          transition: margin-left var(--transition-normal);
          display: flex;
          flex-direction: column;
        "
        onClick={closeMobileSidebar}
      >
        <Header onMenuClick={toggleSidebar} />

        <main
          style={{ flex: "1", padding: "var(--spacing-lg)", background: "var(--color-bg-secondary)" }}
          onClick={closeMobileSidebar}
        >
          <Outlet />
        </main>
      </div>

      {isMobile && mobileSidebarOpen && (
        <div
          style={{ position: "fixed", inset: "0", background: "rgba(0, 0, 0, 0.5)", zIndex: "99" }}
          onClick={closeMobileSidebar}
        />
      )}
    </div>
  );
};

export default AppLayout;
