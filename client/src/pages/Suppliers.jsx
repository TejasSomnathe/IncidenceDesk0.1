import { useState, useEffect, useCallback } from 'react';
import { supplierApi } from '../api/supplierApi';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import ErrorMessage from '../components/common/ErrorMessage';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';

const Suppliers = () => {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ search: '', isActive: '' });
  const [sort, setSort] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', address: '', city: '', isActive: true });
  const [formErrors, setFormErrors] = useState({});
  const [formLoading, setFormLoading] = useState(false);

  const loadSuppliers = useCallback(async () => {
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

      const res = await supplierApi.getSuppliers(params);
      setSuppliers(res.data.suppliers);
      setPagination(prev => ({ ...prev, ...res.data.pagination }));
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, filters, sort]);

  useEffect(() => { loadSuppliers(); }, [loadSuppliers]);

  const handleSearch = (e) => {
    setFilters(prev => ({ ...prev, search: e.target.value }));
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
    setEditingSupplier(null);
    setFormData({ name: '', email: '', phone: '', address: '', city: '', isActive: true });
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditForm = (supplier) => {
    setEditingSupplier(supplier);
    setFormData({
      name: supplier.name,
      email: supplier.email || '',
      phone: supplier.phone || '',
      address: supplier.address || '',
      city: supplier.city || '',
      isActive: supplier.isActive
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const handleFormChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }
    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setFormLoading(true);
    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email?.trim() || undefined,
        phone: formData.phone?.trim() || undefined,
        address: formData.address?.trim() || undefined,
        city: formData.city?.trim() || undefined,
        isActive: formData.isActive
      };

      if (editingSupplier) {
        await supplierApi.updateSupplier(editingSupplier._id, payload);
      } else {
        await supplierApi.createSupplier(payload);
      }
      setFormOpen(false);
      setEditingSupplier(null);
      loadSuppliers();
    } catch (err) {
      const message = err.response?.data?.error?.message || 'Failed to save supplier';
      setFormErrors({ submit: message });
    } finally {
      setFormLoading(false);
    }
  };

  const canManage = user?.role === 'admin' || user?.role === 'manager';

  if (!canManage) {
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
        <p style={{ color: "var(--color-text-muted)", marginTop: "var(--spacing-sm)" }}>Only administrators and managers can manage suppliers.</p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-lg)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--spacing-md)" }}>
        <div>
          <h1 style={{ fontSize: "var(--font-size-2xl)", fontWeight: "700", color: "var(--color-text-primary)" }}>Suppliers</h1>
          <p style={{ color: "var(--color-text-muted)" }}>Manage supplier relationships</p>
        </div>
        <Button variant="primary" onClick={openCreateForm}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Supplier
        </Button>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--spacing-md)", marginBottom: "var(--spacing-lg)", alignItems: "flex-end" }}>
          <Input
            label="Search"
            placeholder="Search by name, email, or city"
            value={filters.search}
            onChange={handleSearch}
            style={{ minWidth: "300px", flex: "1" }}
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

        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "var(--spacing-xl)" }}>
            <div style={{ width: "32px", height: "32px", border: "3px solid var(--color-accent)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 1s linear infinite" }}></div>
          </div>
        ) : error ? (
          <div style={{ padding: "var(--spacing-lg)", textAlign: "center", color: "var(--color-danger)" }}>Failed to load suppliers</div>
        ) : suppliers.length === 0 ? (
          <div style={{ padding: "var(--spacing-xl)", textAlign: "center", color: "var(--color-text-muted)" }}>No suppliers found</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid var(--color-border-light)", textAlign: "left" }}>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                    <button onClick={() => handleSort('name', sort.sortBy === 'name' && sort.sortOrder === 'asc' ? 'desc' : 'asc')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Name</button>
                  </th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Email</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Phone</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>City</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                    <button onClick={() => handleSort('createdAt', sort.sortBy === 'createdAt' && sort.sortOrder === 'asc' ? 'desc' : 'asc')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Created</button>
                  </th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Status</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map(sup => (
                  <tr key={sup._id} style={{ borderBottom: "1px solid var(--color-border-light)" }}>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "500", color: "var(--color-text-primary)" }}>{sup.name}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)" }}>{sup.email || '—'}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)" }}>{sup.phone || '—'}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)" }}>{sup.city || '—'}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing.md)", color: "var(--color-text-secondary)", fontSize: "var(--font-size-xs)" }}>{new Date(sup.createdAt).toLocaleDateString('en-IN')}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing.md)" }}>
                      <StatusBadge status={sup.isActive ? 'active' : 'inactive'} size="sm" />
                    </td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing.md)" }}>
                      <button
                        onClick={() => openEditForm(sup)}
                        style={{ padding: "6px 12px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-sm)", background: "var(--color-bg-primary)", color: "var(--color-text-primary)", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer", transition: "all var(--transition-fast)" }}
                        onMouseEnter={(e) => e.target.style.background = 'var(--color-bg-tertiary)'}
                        onMouseLeave={(e) => e.target.style.background = 'var(--color-bg-primary)'}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && suppliers.length > 0 && (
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

      <Modal
        isOpen={formOpen}
        onClose={() => { setFormOpen(false); setEditingSupplier(null); }}
        title={editingSupplier ? 'Edit Supplier' : 'Create Supplier'}
        size="md"
      >
        <form onSubmit={handleFormSubmit}>
          <div style={{ display: "grid", gap: "var(--spacing-md)" }}>
            <Input
              label="Name"
              value={formData.name}
              onChange={(e) => handleFormChange('name', e.target.value)}
              error={formErrors.name}
              required
              placeholder="Supplier name"
            />
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => handleFormChange('email', e.target.value)}
              error={formErrors.email}
              placeholder="supplier@example.com"
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-md)" }}>
              <Input
                label="Phone"
                value={formData.phone}
                onChange={(e) => handleFormChange('phone', e.target.value)}
                placeholder="+91-XX-XXXX-XXXX"
              />
              <Input
                label="City"
                value={formData.city}
                onChange={(e) => handleFormChange('city', e.target.value)}
                placeholder="City"
              />
            </div>
            <Input
              label="Address"
              value={formData.address}
              onChange={(e) => handleFormChange('address', e.target.value)}
              placeholder="Full address"
            />
            <div className="form-field" style={{ display: "flex", alignItems: "center", gap: "var(--spacing-sm)" }}>
              <input
                type="checkbox"
                id="isActive"
                checked={formData.isActive}
                onChange={(e) => handleFormChange('isActive', e.target.checked)}
                style={{ width: "18px", height: "18px", accentColor: "var(--color-primary)" }}
              />
              <label htmlFor="isActive" style={{ fontSize: "var(--font-size-sm)", fontWeight: "500", cursor: "pointer" }}>Active</label>
            </div>
            {formErrors.submit && (
              <div style={{ padding: "var(--spacing-sm)", background: "#fff5f5", border: "1px solid #fc8181", borderRadius: "var(--radius-md)", color: "var(--color-danger)", fontSize: "var(--font-size-sm)" }}>
                {formErrors.submit}
              </div>
            )}
          </div>
          <div style={{ display: "flex", gap: "var(--spacing-sm)", justifyContent: "flex-end", marginTop: "var(--spacing-lg)" }}>
            <Button variant="secondary" onClick={() => { setFormOpen(false); setEditingSupplier(null); }} disabled={formLoading}>Cancel</Button>
            <Button variant="primary" type="submit" loading={formLoading}>
              {editingSupplier ? 'Update Supplier' : 'Create Supplier'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Suppliers;
