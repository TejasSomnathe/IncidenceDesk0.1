import { useState, useEffect, useCallback } from 'react';
import { userApi } from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import ErrorMessage from '../components/common/ErrorMessage';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import { formatDate } from '../utils/formatDate';

const Users = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ search: '', role: '', isActive: '' });
  const [sort, setSort] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'staff', isActive: true });
  const [formErrors, setFormErrors] = useState({});
  const [formLoading, setFormLoading] = useState(false);

  const loadUsers = useCallback(async () => {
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

      const res = await userApi.getUsers(params);
      setUsers(res.data.users);
      setPagination(prev => ({ ...prev, ...res.data.pagination }));
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, filters, sort]);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const handleSearch = (e) => {
    setFilters(prev => ({ ...prev, search: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleRoleChange = (e) => {
    setFilters(prev => ({ ...prev, role: e.target.value }));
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
    setEditingUser(null);
    setFormData({ name: '', email: '', password: '', role: 'staff', isActive: true });
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditForm = (userToEdit) => {
    setEditingUser(userToEdit);
    setFormData({
      name: userToEdit.name,
      email: userToEdit.email,
      password: '',
      role: userToEdit.role,
      isActive: userToEdit.isActive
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
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Invalid email format';
    if (!editingUser && !formData.password) newErrors.password = 'Password is required';
    if (formData.password && formData.password.length < 8) newErrors.password = 'Password must be at least 8 characters';
    if (!['manager', 'staff'].includes(formData.role)) newErrors.role = 'Invalid role';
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
        email: formData.email.trim(),
        role: formData.role,
        isActive: formData.isActive
      };

      if (formData.password) {
        payload.password = formData.password;
      }

      if (editingUser) {
        await userApi.updateUser(editingUser._id, payload);
      } else {
        await userApi.createUser(payload);
      }
      setFormOpen(false);
      setEditingUser(null);
      loadUsers();
    } catch (err) {
      const message = err.response?.data?.error?.message || 'Failed to save user';
      if (message.includes('email')) setFormErrors({ email: message });
      else setFormErrors({ submit: message });
    } finally {
      setFormLoading(false);
    }
  };

  const handleToggleStatus = async (userToToggle) => {
    if (userToToggle._id === user._id) {
      setError('Cannot change your own account status');
      return;
    }
    try {
      await userApi.toggleStatus(userToToggle._id);
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to update status');
    }
  };

  if (user?.role !== 'admin') {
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
        <p style={{ color: "var(--color-text-muted)", marginTop: "var(--spacing-sm)" }}>Only administrators can manage users.</p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-lg)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--spacing-md)" }}>
        <div>
          <h1 style={{ fontSize: "var(--font-size-2xl)", fontWeight: "700", color: "var(--color-text-primary)" }}>Users</h1>
          <p style={{ color: "var(--color-text-muted)" }}>Manage user accounts and permissions</p>
        </div>
        <Button variant="primary" onClick={openCreateForm}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add User
        </Button>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border_light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--spacing-md)", marginBottom: "var(--spacing-lg)", alignItems: "flex-end" }}>
          <Input
            label="Search"
            placeholder="Search by name or email"
            value={filters.search}
            onChange={handleSearch}
            style={{ minWidth: "300px", flex: "1" }}
          />
          <Select
            label="Role"
            options={[
              { value: '', label: 'All Roles' },
              { value: 'admin', label: 'Admin' },
              { value: 'manager', label: 'Manager' },
              { value: 'staff', label: 'Staff' }
            ]}
            value={filters.role}
            onChange={handleRoleChange}
            style={{ minWidth: "150px" }}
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
          <div style={{ padding: "var(--spacing-lg)", textAlign: "center", color: "var(--color-danger)" }}>Failed to load users</div>
        ) : users.length === 0 ? (
          <div style={{ padding: "var(--spacing-xl)", textAlign: "center", color: "var(--color-text-muted)" }}>No users found</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid var(--color-border_light)", textAlign: "left" }}>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                    <button onClick={() => handleSort('name', sort.sortBy === 'name' && sort.sortOrder === 'asc' ? 'desc' : 'asc')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Name</button>
                  </th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                    <button onClick={() => handleSort('email', sort.sortBy === 'email' && sort.sortOrder === 'asc' ? 'desc' : 'asc')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Email</button>
                  </th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                    <button onClick={() => handleSort('role', sort.sortBy === 'role' && sort.sortOrder === 'asc' ? 'desc' : 'asc')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Role</button>
                  </th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                    <button onClick={() => handleSort('isActive', sort.sortBy === 'isActive' && sort.sortOrder === 'asc' ? 'desc' : 'asc')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Status</button>
                  </th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                    <button onClick={() => handleSort('createdAt', sort.sortBy === 'createdAt' && sort.sortOrder === 'asc' ? 'desc' : 'asc')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Created</button>
                  </th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id} style={{ borderBottom: "1px solid var(--color-border_light)" }}>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "500", color: "var(--color-text-primary)" }}>{u.name}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)" }}>{u.email}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)" }}>
                      <span style={{ textTransform: "capitalize" }}>{u.role}</span>
                    </td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)" }}>
                      <StatusBadge status={u.isActive ? 'active' : 'inactive'} size="sm" />
                    </td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing.md)", color: "var(--color-text-secondary)", fontSize: "var(--font-size-xs)" }}>{formatDate(u.createdAt)}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing.md)" }}>
                      <div style={{ display: "flex", gap: "var(--spacing-xs)" }}>
                        <button
                          onClick={() => openEditForm(u)}
                          style={{ padding: "4px 10px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-sm)", background: "var(--color-bg-primary)", color: "var(--color-text-primary)", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer" }}
                        >Edit</button>
                        {(u._id !== user._id) && (
                          <button
                            onClick={() => handleToggleStatus(u)}
                            style={`padding: 4px 10px; border: 1px solid ${u.isActive ? 'var(--color-warning)' : 'var(--color-success)'}; border-radius: var(--radius-sm); background: ${u.isActive ? 'var(--color-warning)' : 'var(--color-success)'}; color: white; font-size: var(--font-size-xs); font-weight: 500; cursor: pointer;`}
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && users.length > 0 && (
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
        onClose={() => { setFormOpen(false); setEditingUser(null); }}
        title={editingUser ? 'Edit User' : 'Create User'}
        size="md"
      >
        <form onSubmit={handleFormSubmit}>
          <div style={{ display: "grid", gap: "var(--spacing-md)" }}>
            <Input
              label="Full Name"
              value={formData.name}
              onChange={(e) => handleFormChange('name', e.target.value)}
              error={formErrors.name}
              required
              placeholder="John Doe"
            />
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => handleFormChange('email', e.target.value)}
              error={formErrors.email}
              required
              placeholder="user@example.com"
            />
            <Input
              label={editingUser ? 'New Password (leave blank to keep current)' : 'Password'}
              type="password"
              value={formData.password}
              onChange={(e) => handleFormChange('password', e.target.value)}
              error={formErrors.password}
              required={!editingUser}
              placeholder={editingUser ? 'Leave blank to keep current' : 'At least 8 characters'}
              helperText={editingUser ? 'Leave blank to keep current password' : 'Min 8 characters'}
            />
            <Select
              label="Role"
              options={[
                { value: 'manager', label: 'Manager' },
                { value: 'staff', label: 'Staff' }
              ]}
              value={formData.role}
              onChange={(e) => handleFormChange('role', e.target.value)}
              error={formErrors.role}
              required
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
            <Button variant="secondary" onClick={() => { setFormOpen(false); setEditingUser(null); }} disabled={formLoading}>Cancel</Button>
            <Button variant="primary" type="submit" loading={formLoading}>
              {editingUser ? 'Update User' : 'Create User'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Users;
