import { useState, useEffect } from 'react';
import { dashboardApi } from '../api/dashboardApi';
import { formatCurrency, formatNumber } from '../utils/formatCurrency';
import { formatRelativeTime } from '../utils/formatDate';
import Loader from '../components/common/Loader';
import ErrorMessage from '../components/common/ErrorMessage';
import StatCard from '../components/dashboard/StatCard';
import LowStockTable from '../components/dashboard/LowStockTable';
import RecentActivity from '../components/dashboard/RecentActivity';
import StatusBadge from '../components/common/StatusBadge';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const res = await dashboardApi.getSummary();
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "400px" }}>
        <Loader size="lg" />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error} onDismiss={loadDashboard} />;
  }

  const kpis = data?.kpis || {};
  const formatKPI = (val) => val !== undefined ? formatNumber(val) : '0';

  const statCards = [
    { title: 'Active Products', value: formatKPI(kpis.totalProducts), color: 'primary', icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg> },
    { title: 'Available Units', value: formatKPI(kpis.totalAvailable), color: 'success', icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg> },
    { title: 'Reserved Units', value: formatKPI(kpis.totalReserved), color: 'warning', icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/></svg> },
    { title: 'Low Stock Items', value: formatKPI(kpis.lowStockCount), color: 'danger', icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> },
    { title: 'Pending Purchases', value: formatKPI((kpis.pendingPurchases || 0) + (kpis.partialPurchases || 0)), color: 'info', icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="9" r="7"/><path d="M21 21l-4.34-4.34"/><path d="M9 16v-8"/><path d="M5 9h8"/></svg> },
    { title: 'Confirmed Orders', value: formatKPI(kpis.confirmedSales), color: 'primary', icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg> },
    { title: 'Inventory Value', value: formatCurrency(kpis.inventoryValue), color: 'success', icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> }
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-lg)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--spacing-md)" }}>
        <div>
          <h1 style={{ fontSize: "var(--font-size-2xl)", fontWeight: "700", color: "var(--color-text-primary)" }}>Dashboard</h1>
          <p style={{ color: "var(--color-text-muted)" }}>Overview of your inventory operations</p>
        </div>
        <button onClick={loadDashboard} style={{ padding: "10px 20px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-md)", background: "var(--color-bg-primary)", color: "var(--color-text-primary)", fontWeight: "500", display: "flex", alignItems: "center", gap: "var(--spacing-xs)", cursor: "pointer" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          Refresh
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "var(--spacing-md)" }}>
        {statCards.map((card, index) => (
          <StatCard key={index} {...card} />
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "var(--spacing-lg)" }}>
        <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)" }}>
          <h2 style={{ fontSize: "var(--font-size-lg)", fontWeight: "600", marginBottom: "var(--spacing-md)" }}>Inventory by Warehouse</h2>
          {data?.inventoryByWarehouse?.length > 0 ? (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid var(--color-border-light)", textAlign: "left" }}>
                    <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Warehouse</th>
                    <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>On Hand</th>
                    <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Reserved</th>
                    <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Available</th>
                    <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Products</th>
                  </tr>
                </thead>
                <tbody>
                  {data.inventoryByWarehouse.map(wh => (
                    <tr key={wh._id} style={{ borderBottom: "1px solid var(--color-border-light)" }}>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "500" }}>{wh.warehouseName} ({wh.warehouseCode})</td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>{formatNumber(wh.totalOnHand)}</td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>{formatNumber(wh.totalReserved)}</td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontWeight: "500" }}>{formatNumber(wh.totalAvailable)}</td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>{wh.productCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: "var(--color-text-muted)", textAlign: "center", padding: "var(--spacing-lg)" }}>No warehouse data</p>
          )}
        </div>

        <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)" }}>
          <h2 style={{ fontSize: "var(--font-size-lg)", fontWeight: "600", marginBottom: "var(--spacing-md)" }}>Low Stock Products</h2>
          <LowStockTable items={data?.lowStockProducts || []} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "var(--spacing-lg)" }}>
        <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)" }}>
          <h2 style={{ fontSize: "var(--font-size-lg)", fontWeight: "600", marginBottom: "var(--spacing-md)" }}>Recent Stock Movements</h2>
          <RecentActivity
            items={data?.recentMovements || []}
            emptyMessage="No recent movements"
            renderRow={(item) => (
              <>
                <div style="width: 8px; height: 8px; border-radius: 50%; background:
                  {item.movementType === 'PURCHASE_RECEIPT' || item.movementType === 'ORDER_FULFILLMENT' || item.movementType === 'ADJUSTMENT_IN' ? 'var(--color-success)' :
                  item.movementType === 'ORDER_RESERVATION' ? 'var(--color-primary)' :
                  item.movementType === 'ORDER_RELEASE' ? 'var(--color-warning)' : 'var(--color-danger)'};"></div>
                <div style={{ flex: "1", minWidth: "0" }}>
                  <p style={{ fontWeight: "500", color: "var(--color-text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.productName} ({item.sku})</p>
                  <p style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)" }}>{item.warehouseName} · {formatRelativeTime(item.createdAt)}</p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <p style={{ fontWeight: "600", fontFamily: "monospace" }}>{item.movementType === 'ORDER_RELEASE' || item.movementType === 'ORDER_FULFILLMENT' || item.movementType === 'ADJUSTMENT_OUT' ? '-' : '+'}{formatNumber(item.quantity)}</p>
                  <StatusBadge status={item.movementType} size="sm" />
                </div>
              </>
            )}
          />
        </div>

        <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)" }}>
          <h2 style={{ fontSize: "var(--font-size-lg)", fontWeight: "600", marginBottom: "var(--spacing-md)" }}>Recent Purchase Orders</h2>
          <RecentActivity
            items={data?.recentPurchaseOrders || []}
            emptyMessage="No recent purchase orders"
            renderRow={(item) => (
              <>
                <div style="width: 8px; height: 8px; border-radius: 50%; background:
                  {item.status === 'RECEIVED' ? 'var(--color-success)' :
                  item.status === 'PARTIALLY_RECEIVED' ? 'var(--color-warning)' :
                  item.status === 'ORDERED' ? 'var(--color-primary)' : 'var(--color-text-muted)'};"></div>
                <div style={{ flex: "1", minWidth: "0" }}>
                  <p style={{ fontWeight: "500", color: "var(--color-text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.purchaseOrderNumber}</p>
                  <p style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)" }}>{item.supplier?.name} · {formatRelativeTime(item.createdAt)}</p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <StatusBadge status={item.status} size="sm" />
                </div>
              </>
            )}
          />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "var(--spacing-lg)" }}>
        <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)" }}>
          <h2 style={{ fontSize: "var(--font-size-lg)", fontWeight: "600", marginBottom: "var(--spacing-md)" }}>Recent Sales Orders</h2>
          <RecentActivity
            items={data?.recentSalesOrders || []}
            emptyMessage="No recent sales orders"
            renderRow={(item) => (
              <>
                <div style="width: 8px; height: 8px; border-radius: 50%; background:
                  {item.status === 'FULFILLED' ? 'var(--color-success)' :
                  item.status === 'CONFIRMED' ? 'var(--color-primary)' :
                  item.status === 'DRAFT' ? 'var(--color-text-muted)' : 'var(--color-danger)'};"></div>
                <div style={{ flex: "1", minWidth: "0" }}>
                  <p style={{ fontWeight: "500", color: "var(--color-text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.salesOrderNumber}</p>
                  <p style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)" }}>{item.customerName} · {formatRelativeTime(item.createdAt)}</p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <StatusBadge status={item.status} size="sm" />
                </div>
              </>
            )}
          />
        </div>

        <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)" }}>
          <h2 style={{ fontSize: "var(--font-size-lg)", fontWeight: "600", marginBottom: "var(--spacing-md)" }}>Top Selling Products</h2>
          {data?.topSellingProducts?.length > 0 ? (
            <div>
              {data.topSellingProducts.slice(0, 10).map((product, index) => (
                <div key={index} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-md)", padding: "var(--spacing-sm) 0", borderBottom: "1px solid var(--color-border-light)" }}>
                  <span style={{ width: "24px", height: "24px", borderRadius: "50%", background: "var(--color-primary)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "var(--font-size-xs)", fontWeight: "600" }}>{index + 1}</span>
                  <div style={{ flex: "1", minWidth: "0" }}>
                    <p style={{ fontWeight: "500", color: "var(--color-text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{product.productName}</p>
                    <p style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)", fontFamily: "monospace" }}>{product.sku}</p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p style={{ fontWeight: "600", fontFamily: "monospace" }}>{formatNumber(product.totalQuantity)} units</p>
                    <p style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)" }}>{formatCurrency(product.totalValue)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: "var(--color-text-muted)", textAlign: "center", padding: "var(--spacing-lg)" }}>No sales data</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
