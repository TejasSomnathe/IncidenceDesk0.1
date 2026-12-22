import { useState, useEffect, useCallback } from 'react';
import { salesOrderApi } from '../api/salesOrderApi';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import ErrorMessage from '../components/common/ErrorMessage';
import StatusBadge from '../components/common/StatusBadge';
import SalesOrderForm from '../components/orders/SalesOrderForm';
import { formatCurrency, formatNumber } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';

const SalesOrders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ status: '', warehouse: '', search: '' });
  const [sort, setSort] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [viewOrder, setViewOrder] = useState(null);

  const loadOrders = useCallback(async () => {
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

      const res = await salesOrderApi.getSalesOrders(params);
      setOrders(res.data.salesOrders);
      setPagination(prev => ({ ...prev, ...res.data.pagination }));
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load sales orders');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, filters, sort]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const handleSearch = (e) => {
    setFilters(prev => ({ ...prev, search: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleStatusChange = (e) => {
    setFilters(prev => ({ ...prev, status: e.target.value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleSort = (sortBy, sortOrder) => {
    setSort({ sortBy, sortOrder });
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, page }));
  };

  const openCreateForm = () => {
    setEditingOrder(null);
    setFormOpen(true);
  };

  const openEditForm = (order) => {
    if (order.status !== 'DRAFT') return;
    if (user?.role === 'staff' && order.createdBy !== user._id) return;
    setEditingOrder(order);
    setFormOpen(true);
  };

  const handleFormSuccess = () => {
    loadOrders();
  };

  const handleView = (order) => {
    if (user?.role === 'staff' && order.createdBy !== user._id) return;
    setViewOrder(order);
  };

  const handleConfirm = async (order) => {
    if (order.status !== 'DRAFT') return;
    if (!window.confirm('Confirm this sales order? This will reserve stock.')) return;
    try {
      await salesOrderApi.confirmOrder(order._id);
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to confirm order');
    }
  };

  const handleFulfill = async (order) => {
    if (order.status !== 'CONFIRMED') return;
    if (!window.confirm('Fulfill this sales order? This will reduce on-hand stock.')) return;
    try {
      await salesOrderApi.fulfillOrder(order._id);
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to fulfill order');
    }
  };

  const handleCancel = async (order) => {
    if (!['DRAFT', 'CONFIRMED'].includes(order.status)) return;
    if (user?.role === 'staff' && order.status === 'CONFIRMED') return;
    if (user?.role === 'staff' && order.createdBy !== user._id) return;
    if (!window.confirm('Cancel this sales order?')) return;
    try {
      await salesOrderApi.cancelOrder(order._id);
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to cancel order');
    }
  };

  const canCreate = ['admin', 'manager', 'staff'].includes(user?.role);
  const canManage = ['admin', 'manager'].includes(user?.role);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-lg)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--spacing-md)" }}>
        <div>
          <h1 style={{ fontSize: "var(--font-size-2xl)", fontWeight: "700", color: "var(--color-text-primary)" }}>Sales Orders</h1>
          <p style={{ color: "var(--color-text-muted)" }}>Manage customer orders</p>
        </div>
        {canCreate && (
          <Button variant="primary" onClick={openCreateForm}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Create Order
          </Button>
        )}
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      <div style={{ background: "var(--color-bg-primary)", border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-lg)", padding: "var(--spacing-lg)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--spacing-md)", marginBottom: "var(--spacing-lg)", alignItems: "flex-end" }}>
          <Input
            label="Search"
            placeholder="Search by order number or customer"
            value={filters.search}
            onChange={handleSearch}
            style={{ minWidth: "250px", flex: "1" }}
          />
          <Select
            label="Status"
            options={[
              { value: '', label: 'All Status' },
              { value: 'DRAFT', label: 'Draft' },
              { value: 'CONFIRMED', label: 'Confirmed' },
              { value: 'FULFILLED', label: 'Fulfilled' },
              { value: 'CANCELLED', label: 'Cancelled' }
            ]}
            value={filters.status}
            onChange={handleStatusChange}
            style={{ minWidth: "180px" }}
          />
        </div>

        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "var(--spacing-xl)" }}>
            <div style={{ width: "32px", height: "32px", border: "3px solid var(--color-accent)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 1s linear infinite" }}></div>
          </div>
        ) : error ? (
          <div style={{ padding: "var(--spacing-lg)", textAlign: "center", color: "var(--color-danger)" }}>Failed to load orders</div>
        ) : orders.length === 0 ? (
          <div style={{ padding: "var(--spacing-xl)", textAlign: "center", color: "var(--color-text-muted)" }}>No sales orders found</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid var(--color-border-light)", textAlign: "left" }}>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                    <button onClick={() => handleSort('salesOrderNumber', sort.sortBy === 'salesOrderNumber' && sort.sortOrder === 'asc' ? 'desc' : 'asc')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Order Number</button>
                  </th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Customer</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Warehouse</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Items</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Order Value</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                    <button onClick={() => handleSort('createdAt', sort.sortBy === 'createdAt' && sort.sortOrder === 'asc' ? 'desc' : 'asc')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Created</button>
                  </th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Status</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Created By</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => {
                  const isOwn = order.createdBy === user._id;
                  return (
                    <tr key={order._id} style={{ borderBottom: "1px solid var(--color-border-light)" }}>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "500", color: "var(--color-text-primary)", fontFamily: "monospace", fontSize: "var(--font-size-xs)" }}>{order.salesOrderNumber}</td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)" }}>
                        <div style={{ fontWeight: "500" }}>{order.customerName}</div>
                        <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)" }}>{order.customerEmail}</div>
                      </td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)" }}>{order.warehouse?.name || '—'}</td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>{order.items?.length || 0}</td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontWeight: "500", fontFamily: "monospace" }}>{formatCurrency(order.subtotal)}</td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing.md)", color: "var(--color-text-secondary)", fontSize: "var(--font-size-xs)" }}>{formatDate(order.createdAt)}</td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing.md)" }}>
                        <StatusBadge status={order.status} size="sm" />
                      </td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing.md)", color: "var(--color-text-secondary)", fontSize: "var(--font-size-xs)" }}>{order.createdBy?.name || '—'}</td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing.md)" }}>
                        <div style={{ display: "flex", gap: "var(--spacing-xs)", flexWrap: "wrap" }}>
                          {isOwn || canManage ? (
                            <button onClick={() => handleView(order)} style={{ padding: "4px 10px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-sm)", background: "var(--color-bg-primary)", color: "var(--color-text-primary)", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer" }}>View</button>
                          ) : null}
                          {(isOwn || canManage) && order.status === 'DRAFT' && (
                            <button onClick={() => openEditForm(order)} style={{ padding: "4px 10px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-sm)", background: "var(--color-bg-primary)", color: "var(--color-text-primary)", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer" }}>Edit</button>
                          )}
                          {canManage && order.status === 'DRAFT' && (
                            <button onClick={() => handleConfirm(order)} style={{ padding: "4px 10px", border: "1px solid var(--color-primary)", borderRadius: "var(--radius-sm)", background: "var(--color-primary)", color: "white", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer" }}>Confirm</button>
                          )}
                          {canManage && order.status === 'CONFIRMED' && (
                            <button onClick={() => handleFulfill(order)} style={{ padding: "4px 10px", border: "1px solid var(--color-success)", borderRadius: "var(--radius-sm)", background: "var(--color-success)", color: "white", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer" }}>Fulfill</button>
                          )}
                          {canManage && order.status === 'CONFIRMED' && (
                            <button onClick={() => handleCancel(order)} style={{ padding: "4px 10px", border: "1px solid var(--color-warning)", borderRadius: "var(--radius-sm)", background: "var(--color-warning)", color: "white", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer" }}>Cancel</button>
                          )}
                          {(isOwn || canManage) && order.status === 'DRAFT' && (
                            <button onClick={() => handleCancel(order)} style={{ padding: "4px 10px", border: "1px solid var(--color-danger)", borderRadius: "var(--radius-sm)", background: "var(--color-danger)", color: "white", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer" }}>Cancel</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && orders.length > 0 && (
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

      <SalesOrderForm
        isOpen={formOpen}
        onClose={() => { setFormOpen(false); setEditingOrder(null); }}
        onSuccess={handleFormSuccess}
        initialData={editingOrder}
      />

      {viewOrder && (
        <div
          style={{ position: "fixed", inset: "0", zIndex: "1000", display: "flex", alignItems: "center", justifyContent: "center", padding: "var(--spacing-md)", background: "rgba(0, 0, 0, 0.5)", animation: "fadeIn 0.2s ease" }}
          onClick={() => setViewOrder(null)}
        >
          <div
            style={{ maxWidth: "800px", width: "100%", maxHeight: "90vh", background: "var(--color-bg-primary)", borderRadius: "var(--radius-lg)", boxShadow: "var(--color-shadow-lg)", overflow: "hidden", animation: "slideUp 0.2s ease" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "var(--spacing-md) var(--spacing-lg)", borderBottom: "1px solid var(--color-border_light)" }}>
              <h2 style={{ fontSize: "var(--font-size-lg)", fontWeight: "600" }}>{viewOrder.salesOrderNumber}</h2>
              <button onClick={() => setViewOrder(null)} style={{ width: "32px", height: "32px", borderRadius: "var(--radius-md)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-text-muted)" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div style={{ padding: "var(--spacing-lg)", overflowY: "auto", maxHeight: "calc(90vh - 80px)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-lg)", marginBottom: "var(--spacing-lg)" }}>
                <div>
                  <h3 style={{ fontSize: "var(--font-size-sm)", fontWeight: "600", color: "var(--color-text-muted)", marginBottom: "var(--spacing-xs)" }}>Customer</h3>
                  <p style={{ fontWeight: "500" }}>{viewOrder.customerName}</p>
                  <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>{viewOrder.customerEmail}</p>
                  {viewOrder.customerPhone && <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>{viewOrder.customerPhone}</p>}
                </div>
                <div>
                  <h3 style={{ fontSize: "var(--font-size-sm)", fontWeight: "600", color: "var(--color-text-muted)", marginBottom: "var(--spacing-xs)" }}>Warehouse</h3>
                  <p style={{ fontWeight: "500" }}>{viewOrder.warehouse?.name || '—'}</p>
                  <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>{viewOrder.warehouse?.code || '—'}</p>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-md)", marginBottom: "var(--spacing-lg)", flexWrap: "wrap" }}>
                <StatusBadge status={viewOrder.status} size="md" />
                <span style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>Created: {formatDate(viewOrder.createdAt)}</span>
                {viewOrder.confirmedAt && <span style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>Confirmed: {formatDate(viewOrder.confirmedAt)}</span>}
                {viewOrder.fulfilledAt && <span style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>Fulfilled: {formatDate(viewOrder.fulfilledAt)}</span>}
                {viewOrder.cancelledAt && <span style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>Cancelled: {formatDate(viewOrder.cancelledAt)}</span>}
                <span style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>By: {viewOrder.createdBy?.name || '—'}</span>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--color-border-light)", textAlign: "left" }}>
                      <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Product</th>
                      <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Qty</th>
                      <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Unit Price</th>
                      <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewOrder.items?.map((item, index) => (
                      <tr key={index} style={{ borderBottom: "1px solid var(--color-border_light)" }}>
                        <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "500" }}>{item.product?.name || 'Unknown'}</td>
                        <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>{formatNumber(item.quantity)}</td>
                        <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontFamily: "monospace" }}>{formatCurrency(item.unitPrice)}</td>
                        <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontFamily: "monospace" }}>{formatCurrency(item.quantity * item.unitPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={2} style={{ padding: "var(--spacing-md)", textAlign: "right", fontWeight: "600" }}>Subtotal:</td>
                      <td style={{ padding: "var(--spacing-md)", textAlign: "right", fontWeight: "700", fontFamily: "monospace" }}>{formatCurrency(viewOrder.subtotal)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              {viewOrder.notes && (
                <div style={{ marginTop: "var(--spacing-lg)", padding: "var(--spacing-md)", background: "var(--color-bg-tertiary)", borderRadius: "var(--radius-md)" }}>
                  <h4 style={{ fontSize: "var(--font-size-sm)", fontWeight: "600", marginBottom: "var(--spacing-xs)" }}>Notes</h4>
                  <p style={{ color: "var(--color-text-secondary)" }}>{viewOrder.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesOrders;
