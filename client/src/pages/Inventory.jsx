import { useState, useEffect, useCallback } from 'react';
import { inventoryApi } from '../api/inventoryApi';
import { productApi } from '../api/productApi';
import { warehouseApi } from '../api/warehouseApi';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import ErrorMessage from '../components/common/ErrorMessage';
import InventoryTable from '../components/inventory/InventoryTable';
import StockAdjustmentForm from '../components/inventory/StockAdjustmentForm';

const Inventory = () => {
  const { user } = useAuth();
  const [inventory, setInventory] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ warehouse: '', product: '', category: '', lowStock: '' });
  const [sort, setSort] = useState({ sortBy: 'availableQuantity', sortOrder: 'asc' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [adjustmentOpen, setAdjustmentOpen] = useState(false);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);

  const loadInventory = useCallback(async () => {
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

      const res = await inventoryApi.getInventory(params);
      setInventory(res.data.inventory);
      setPagination(prev => ({ ...prev, ...res.data.pagination }));
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, filters, sort]);

  const loadWarehouses = async () => {
    try {
      const res = await warehouseApi.getWarehouses({ isActive: 'true' });
      setWarehouses(res.data.warehouses);
    } catch (e) { console.error(e); }
  };

  const loadProducts = async () => {
    try {
      const res = await productApi.getProducts({ isActive: 'true' });
      setProducts(res.data.products);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    loadInventory();
    loadWarehouses();
    loadProducts();
  }, [loadInventory]);

  const handleWarehouseChange = (e) => {
    setFilters(prev => ({ ...prev, warehouse: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleCategoryChange = (e) => {
    setFilters(prev => ({ ...prev, category: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleLowStockChange = (e) => {
    setFilters(prev => ({ ...prev, lowStock: e.target.checked ? 'true' : '' }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleSort = (sortBy, sortOrder) => {
    setSort({ sortBy, sortOrder });
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, page }));
  };

  const handleAdjustSuccess = () => {
    loadInventory();
  };

  const canAdjust = user?.role === 'admin' || user?.role === 'manager';

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-lg)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--spacing-md)" }}>
        <div>
          <h1 style={{ fontSize: "var(--font-size-2xl)", fontWeight: "700", color: "var(--color-text-primary)" }}>Inventory</h1>
          <p style={{ color: "var(--color-text-muted)" }}>Track stock levels across warehouses</p>
        </div>
        {canAdjust && (
          <Button variant="primary" onClick={() => setAdjustmentOpen(true)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Adjust Stock
          </Button>
        )}
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--spacing-md)", marginBottom: "var(--spacing-lg)", alignItems: "flex-end" }}>
          <Select
            label="Warehouse"
            options={[{ value: '', label: 'All Warehouses' }, ...warehouses.map(w => ({ value: w._id, label: `${w.name} (${w.code})` }))]}
            value={filters.warehouse}
            onChange={handleWarehouseChange}
            style={{ minWidth: "250px" }}
          />
          <Select
            label="Category"
            options={[
              { value: '', label: 'All Categories' },
              { value: 'Electronics', label: 'Electronics' },
              { value: 'Accessories', label: 'Accessories' },
              { value: 'Components', label: 'Components' }
            ]}
            value={filters.category}
            onChange={handleCategoryChange}
            style={{ minWidth: "180px" }}
          />
          <label style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", fontSize: "var(--font-size-sm)", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={filters.lowStock === 'true'}
              onChange={handleLowStockChange}
              style={{ width: "18px", height: "18px", accentColor: "var(--color-primary)" }}
            />
            <span>Low Stock Only</span>
          </label>
        </div>

        <InventoryTable
          inventory={inventory}
          pagination={pagination}
          onPageChange={handlePageChange}
          onSort={handleSort}
          sortBy={sort.sortBy}
          sortOrder={sort.sortOrder}
          loading={loading}
          error={error}
        />
      </div>

      <StockAdjustmentForm
        isOpen={adjustmentOpen}
        onClose={() => setAdjustmentOpen(false)}
        onSuccess={handleAdjustSuccess}
        warehouseOptions={warehouses}
        productOptions={products}
      />
    </div>
  );
};

export default Inventory;
