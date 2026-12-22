import { useState, useEffect, useCallback } from 'react';
import { productApi } from '../api/productApi';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import ErrorMessage from '../components/common/ErrorMessage';
import Loader from '../components/common/Loader';
import ProductForm from '../components/products/ProductForm';
import ProductTable from '../components/products/ProductTable';

const Products = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ search: '', category: '', isActive: '' });
  const [sort, setSort] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const loadProducts = useCallback(async () => {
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

      const res = await productApi.getProducts(params);
      setProducts(res.data.products);
      setPagination(prev => ({ ...prev, ...res.data.pagination }));
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, filters, sort]);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const handleSearch = (e) => {
    setFilters(prev => ({ ...prev, search: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleCategoryChange = (e) => {
    setFilters(prev => ({ ...prev, category: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleStatusChange = (e) => {
    setFilters(prev => ({ ...prev, isActive: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleSort = (sortBy, sortOrder) => {
    setSort({ sortBy, sortOrder });
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, page }));
  };

  const openCreateForm = () => {
    setEditingProduct(null);
    setFormOpen(true);
  };

  const openEditForm = (product) => {
    setEditingProduct(product);
    setFormOpen(true);
  };

  const handleFormSuccess = () => {
    loadProducts();
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Deactivate "${product.name}"?`)) return;
    try {
      await productApi.updateProduct(product._id, { isActive: false });
      loadProducts();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to deactivate product');
    }
  };

  const canManage = user?.role === 'admin' || user?.role === 'manager';

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-lg)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--spacing-md)" }}>
        <div>
          <h1 style={{ fontSize: "var(--font-size-2xl)", fontWeight: "700", color: "var(--color-text-primary)" }}>Products</h1>
          <p style={{ color: "var(--color-text-muted)" }}>Manage your product catalog</p>
        </div>
        {canManage && (
          <Button variant="primary" onClick={openCreateForm}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add Product
          </Button>
        )}
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--spacing-md)", marginBottom: "var(--spacing-lg)", alignItems: "flex-end" }}>
          <Input
            label="Search"
            placeholder="Search by name or SKU"
            value={filters.search}
            onChange={handleSearch}
            style={{ minWidth: "250px", flex: "1" }}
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
          <Select
            label="Status"
            options={[
              { value: '', label: 'All' },
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Inactive' }
            ]}
            value={filters.isActive}
            onChange={handleStatusChange}
            style={{ minWidth: "150px" }}
          />
        </div>

        <ProductTable
          products={products}
          pagination={pagination}
          onPageChange={handlePageChange}
          onSort={handleSort}
          sortBy={sort.sortBy}
          sortOrder={sort.sortOrder}
          loading={loading}
          error={error}
        />
      </div>

      <ProductForm
        isOpen={formOpen}
        onClose={() => { setFormOpen(false); setEditingProduct(null); }}
        onSuccess={handleFormSuccess}
        initialData={editingProduct}
      />
    </div>
  );
};

export default Products;
