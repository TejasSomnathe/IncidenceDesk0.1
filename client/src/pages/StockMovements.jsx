import { useState, useEffect, useCallback } from 'react';
import { inventoryApi } from '../api/inventoryApi';
import { productApi } from '../api/productApi';
import { warehouseApi } from '../api/warehouseApi';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import ErrorMessage from '../components/common/ErrorMessage';
import StatusBadge from '../components/common/StatusBadge';
import { formatNumber } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';

const StockMovements = () => {
  const { user } = useAuth();
  const [movements, setMovements] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ movementType: '', warehouse: '', product: '', startDate: '', endDate: '' });
  const [sort, setSort] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);

  const loadMovements = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        sortBy: `${sort.sortBy}:${sort.sortOrder}`,
        ...filters
      };
      Object.keys(params).forEach(key => params[key] === '' && delete params[key]);

      const res = await inventoryApi.getStockMovements(params);
      setMovements(res.data.movements);
      setPagination(prev => ({ ...prev, ...res.data.pagination }));
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load stock movements');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, filters, sort]);

  const loadProducts = async () => {
    try {
      const res = await productApi.getProducts({ isActive: 'true', limit: 100 });
      setProducts(res.data.products);
    } catch (e) { console.error(e); }
  };

  const loadWarehouses = async () => {
    try {
      const res = await warehouseApi.getWarehouses({ isActive: 'true' });
      setWarehouses(res.data.warehouses);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    loadMovements();
    loadProducts();
    loadWarehouses();
  }, [loadMovements]);

  const handleMovementTypeChange = (e) => {
    setFilters(prev => ({ ...prev, movementType: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleWarehouseChange = (e) => {
    setFilters(prev => ({ ...prev, warehouse: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleProductChange = (e) => {
    setFilters(prev => ({ ...prev, product: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleDateChange = (field, e) => {
    setFilters(prev => ({ ...prev, [field]: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleSort = (sortBy, sortOrder) => {
    setSort({ sortBy, sortOrder });
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, page }));
  };

  const canView = user?.role === 'admin' || user?.role === 'manager';

  if (!canView) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "400px", textAlign: "center" }}>
        <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "var(--color-bg-tertiary)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "var(--spacing-md)" }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="1.5">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <h2 style={{ fontSize: "var(--font-size-xl)", fontWeight: "600", color: "var(--color-text-primary)" }}>Access Denied</h2>
        <p style={{ color: "var(--color-text-muted)", marginTop: "var(--spacing-sm)" }}>Only administrators and managers can view stock movements.</p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-lg)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--spacing-md)" }}>
        <div>
          <h1 style={{ fontSize: "var(--font-size-2xl)", fontWeight: "700", color: "var(--color-text-primary)" }}>Stock Movements</h1>
          <p style={{ color: "var(--color-text-muted)" }}>Inventory ledger - complete history of stock changes</p>
        </div>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--spacing-md)", marginBottom: "var(--spacing-lg)", alignItems: "flex-end" }}>
          <Select
            label="Movement Type"
            options={[
              { value: '', label: 'All Types' },
              { value: 'PURCHASE_RECEIPT', label: 'Purchase Receipt' },
              { value: 'ORDER_RESERVATION', label: 'Order Reservation' },
              { value: 'ORDER_RELEASE', label: 'Order Release' },
              { value: 'ORDER_FULFILLMENT', label: 'Order Fulfillment' },
              { value: 'ADJUSTMENT_IN', label: 'Adjustment In' },
              { value: 'ADJUSTMENT_OUT', label: 'Adjustment Out' }
            ]}
            value={filters.movementType}
            onChange={handleMovementTypeChange}
            style={{ minWidth: "200px" }}
          />
          <Select
            label="Warehouse"
            options={[{ value: '', label: 'All Warehouses' }, ...warehouses.map(w => ({ value: w._id, label: `${w.name} (${w.code})` }))]}
            value={filters.warehouse}
            onChange={handleWarehouseChange}
            style={{ minWidth: "200px" }}
          />
          <Select
            label="Product"
            options={[{ value: '', label: 'All Products' }, ...products.map(p => ({ value: p._id, label: `${p.name} (${p.sku})` }))]}
            value={filters.product}
            onChange={handleProductChange}
            style={{ minWidth: "250px", flex: "1" }}
          />
          <Input
            label="Start Date"
            type="date"
            value={filters.startDate}
            onChange={(e) => handleDateChange('startDate', e)}
            style={{ minWidth: "160px" }}
          />
          <Input
            label="End Date"
            type="date"
            value={filters.endDate}
            onChange={(e) => handleDateChange('endDate', e)}
            style={{ minWidth: "160px" }}
          />
        </div>

        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "var(--spacing-xl)" }}>
            <div style={{ width: "32px", height: "32px", border: "3px solid var(--color-accent)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 1s linear infinite" }}></div>
          </div>
        ) : error ? (
          <div style={{ padding: "var(--spacing-lg)", textAlign: "center", color: "var(--color-danger)" }}>Failed to load movements</div>
        ) : movements.length === 0 ? (
          <div style={{ padding: "var(--spacing-xl)", textAlign: "center", color: "var(--color-text-muted)" }}>No stock movements found</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid var(--color-border_light)", textAlign: "left" }}>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                    <button onClick={() => handleSort('createdAt', sort.sortBy === 'createdAt' && sort.sortOrder === 'asc' ? 'desc' : 'asc')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Date</button>
                  </th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Product</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>SKU</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Warehouse</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Type</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Qty</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Reference</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Performed By</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Note</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((movement, index) => (
                  <tr key={index} style={{ borderBottom: "1px solid var(--color-border_light)" }}>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)", fontSize: "var(--font-size-xs)" }}>{formatDate(movement.createdAt)}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "500", color: "var(--color-text-primary)" }}>{movement.productName}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)", fontFamily: "monospace", fontSize: "var(--font-size-xs)" }}>{movement.sku}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)" }}>{movement.warehouseName}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)" }}>
                      <StatusBadge status={movement.movementType} size="sm" />
                    </td>
                    <td style="padding: var(--spacing-sm) var(--spacing-md); text-align: right; font-weight: 500; font-family: monospace; color:
                      {movement.movementType === 'ORDER_RELEASE' || movement.movementType === 'ORDER_FULFILLMENT' || movement.movementType === 'ADJUSTMENT_OUT' ? 'var(--color-danger)' : 'var(--color-success)'};">
                      {movement.movementType === 'ORDER_RELEASE' || movement.movementType === 'ORDER_FULFILLMENT' || movement.movementType === 'ADJUSTMENT_OUT' ? '-' : '+'}{formatNumber(movement.quantity)}
                    </td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)", fontSize: "var(--font-size-xs)" }}>
                      {movement.referenceType}: {movement.referenceId?.toString().slice(-8)}
                    </td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)", fontSize: "var(--font-size-xs)" }}>{movement.performedByName}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing.md)", color: "var(--color-text-muted)", fontSize: "var(--font-size-xs)", maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{movement.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && movements.length > 0 && (
          <div style={{ display: "flex", justifyContent: "center", marginTop: "var(--spacing-lg)" }}>
            <nav style={{ display: "flex", alignItems: "center", gap: "var(--spacing-sm)" }}>
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                style={{ padding: "8px 12px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-md)", background: "var(--color-bg-primary)" }}
              >Previous</button>
              <span style={{ padding: "0 var(--spacing-md)", color: "var(--color-text-secondary)" }}>
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page === pagination.pages}
                style={{ padding: "8px 12px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-md)", background: "var(--color-bg-primary)" }}
              >Next</button>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
};

export default StockMovements;
