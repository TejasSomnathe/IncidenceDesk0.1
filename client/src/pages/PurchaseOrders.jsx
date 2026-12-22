import { useState, useEffect, useCallback } from 'react';
import { purchaseOrderApi } from '../api/purchaseOrderApi';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import ErrorMessage from '../components/common/ErrorMessage';
import StatusBadge from '../components/common/StatusBadge';
import PurchaseOrderForm from '../components/orders/PurchaseOrderForm';
import ReceiveStockForm from '../components/orders/ReceiveStockForm';
import { formatCurrency, formatNumber } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';

const PurchaseOrders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ status: '', supplier: '', warehouse: '', search: '' });
  const [sort, setSort] = useState({ sortBy: 'createdAt', sortOrder: 'desc' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [viewOrder, setViewOrder] = useState(null);
  const [receiveOrder, setReceiveOrder] = useState(null);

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

      const res = await purchaseOrderApi.getPurchaseOrders(params);
      setOrders(res.data.purchaseOrders);
      setPagination(prev => ({ ...prev, ...res.data.pagination }));
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load purchase orders');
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
    setEditingOrder(order);
    setFormOpen(true);
  };

  const handleFormSuccess = () => {
    loadOrders();
  };

  const handleView = (order) => {
    setViewOrder(order);
  };

  const handleReceive = (order) => {
    if (!['ORDERED', 'PARTIALLY_RECEIVED'].includes(order.status)) return;
    setReceiveOrder(order);
  };

  const handlePlace = async (order) => {
    if (order.status !== 'DRAFT') return;
    if (!window.confirm('Place this purchase order?')) return;
    try {
      await purchaseOrderApi.placeOrder(order._id);
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to place order');
    }
  };

  const handleCancel = async (order) => {
    if (!['DRAFT', 'ORDERED'].includes(order.status)) return;
    if (!window.confirm('Cancel this purchase order?')) return;
    try {
      await purchaseOrderApi.cancelOrder(order._id);
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to cancel order');
    }
  };

  const canManage = user?.role === 'admin' || user?.role === 'manager';

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-lg)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--spacing-md)" }}>
        <div>
          <h1 style={{ fontSize: "var(--font-size-2xl)", fontWeight: "700", color: "var(--color-text-primary)" }}>Purchase Orders</h1>
          <p style={{ color: "var(--color-text-muted)" }}>Manage incoming stock orders</p>
        </div>
        {canManage && (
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
            placeholder="Search by PO number"
            value={filters.search}
            onChange={handleSearch}
            style={{ minWidth: "250px", flex: "1" }}
          />
          <Select
            label="Status"
            options={[
              { value: '', label: 'All Status' },
              { value: 'DRAFT', label: 'Draft' },
              { value: 'ORDERED', label: 'Ordered' },
              { value: 'PARTIALLY_RECEIVED', label: 'Partially Received' },
              { value: 'RECEIVED', label: 'Received' },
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
          <div style={{ padding: "var(--spacing-xl)", textAlign: "center", color: "var(--color-text-muted)" }}>No purchase orders found</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid var(--color-border-light)", textAlign: "left" }}>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                    <button onClick={() => handleSort('purchaseOrderNumber', sort.sortBy === 'purchaseOrderNumber' && sort.sortOrder === 'asc' ? 'desc' : 'asc')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>PO Number</button>
                  </th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Supplier</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Warehouse</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Items</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Total Value</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                    <button onClick={() => handleSort('createdAt', sort.sortBy === 'createdAt' && sort.sortOrder === 'asc' ? 'desc' : 'asc')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Created</button>
                  </th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Status</th>
                  <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order._id} style={{ borderBottom: "1px solid var(--color-border-light)" }}>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "500", color: "var(--color-text-primary)", fontFamily: "monospace", fontSize: "var(--font-size-xs)" }}>{order.purchaseOrderNumber}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)" }}>{order.supplier?.name || '—'}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)" }}>{order.warehouse?.name || '—'}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>{order.itemCount}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontWeight: "500", fontFamily: "monospace" }}>{formatCurrency(order.totalValue)}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing.md)", color: "var(--color-text-secondary)", fontSize: "var(--font-size-xs)" }}>{formatDate(order.createdAt)}</td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing.md)" }}>
                      <StatusBadge status={order.status} size="sm" />
                    </td>
                    <td style={{ padding: "var(--spacing-sm) var(--spacing.md)" }}>
                      <div style={{ display: "flex", gap: "var(--spacing-xs)", flexWrap: "wrap" }}>
                        <button onClick={() => handleView(order)} style={{ padding: "4px 10px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-sm)", background: "var(--color-bg-primary)", color: "var(--color-text-primary)", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer" }}>View</button>
                        {canManage && order.status === 'DRAFT' && (
                          <button onClick={() => openEditForm(order)} style={{ padding: "4px 10px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-sm)", background: "var(--color-bg-primary)", color: "var(--color-text-primary)", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer" }}>Edit</button>
                        )}
                        {canManage && order.status === 'DRAFT' && (
                          <button onClick={() => handlePlace(order)} style={{ padding: "4px 10px", border: "1px solid var(--color-primary)", borderRadius: "var(--radius-sm)", background: "var(--color-primary)", color: "white", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer" }}>Place</button>
                        )}
                        {canManage && ['ORDERED', 'PARTIALLY_RECEIVED'].includes(order.status) && (
                          <button onClick={() => handleReceive(order)} style={{ padding: "4px 10px", border: "1px solid var(--color-success)", borderRadius: "var(--radius-sm)", background: "var(--color-success)", color: "white", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer" }}>Receive</button>
                        )}
                        {canManage && ['DRAFT', 'ORDERED'].includes(order.status) && (
                          <button onClick={() => handleCancel(order)} style={{ padding: "4px 10px", border: "1px solid var(--color-danger)", borderRadius: "var(--radius-sm)", background: "var(--color-danger)", color: "white", fontSize: "var(--font-size-xs)", fontWeight: "500", cursor: "pointer" }}>Cancel</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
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

      <PurchaseOrderForm
        isOpen={formOpen}
        onClose={() => { setFormOpen(false); setEditingOrder(null); }}
        onSuccess={handleFormSuccess}
        initialData={editingOrder}
      />

      <ReceiveStockForm
        isOpen={!!receiveOrder}
        onClose={() => setReceiveOrder(null)}
        onSuccess={handleFormSuccess}
        purchaseOrder={receiveOrder}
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
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "var(--spacing-md) var(--spacing-lg)", borderBottom: "1px solid var(--color-border-light)" }}>
              <h2 style={{ fontSize: "var(--font-size-lg)", fontWeight: "600" }}>{viewOrder.purchaseOrderNumber}</h2>
              <button onClick={() => setViewOrder(null)} style={{ width: "32px", height: "32px", borderRadius: "var(--radius-md)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-text-muted)" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div style={{ padding: "var(--spacing-lg)", overflowY: "auto", maxHeight: "calc(90vh - 80px)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-lg)", marginBottom: "var(--spacing-lg)" }}>
                <div>
                  <h3 style={{ fontSize: "var(--font-size-sm)", fontWeight: "600", color: "var(--color-text-muted)", marginBottom: "var(--spacing-xs)" }}>Supplier</h3>
                  <p style={{ fontWeight: "500" }}>{viewOrder.supplier?.name || '—'}</p>
                  <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>{viewOrder.supplier?.email || '—'}</p>
                </div>
                <div>
                  <h3 style={{ fontSize: "var(--font-size-sm)", fontWeight: "600", color: "var(--color-text-muted)", marginBottom: "var(--spacing-xs)" }}>Warehouse</h3>
                  <p style={{ fontWeight: "500" }}>{viewOrder.warehouse?.name || '—'}</p>
                  <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>{viewOrder.warehouse?.code || '—'}</p>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-md)", marginBottom: "var(--spacing-lg)" }}>
                <StatusBadge status={viewOrder.status} size="md" />
                <span style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>Created: {formatDate(viewOrder.createdAt)}</span>
                {viewOrder.orderedAt && <span style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>Ordered: {formatDate(viewOrder.orderedAt)}</span>}
                {viewOrder.completedAt && <span style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-muted)" }}>Completed: {formatDate(viewOrder.completedAt)}</span>}
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--color-border-light)", textAlign: "left" }}>
                      <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Product</th>
                      <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Ordered</th>
                      <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Received</th>
                      <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Remaining</th>
                      <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Unit Cost</th>
                      <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewOrder.items?.map((item, index) => (
                      <tr key={index} style={{ borderBottom: "1px solid var(--color-border-light)" }}>
                        <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "500" }}>{item.product?.name || 'Unknown'}</td>
                        <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>{formatNumber(item.orderedQuantity)}</td>
                        <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>{formatNumber(item.receivedQuantity)}</td>
                        <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontWeight: "500", color: "var(--color-warning)" }}>{formatNumber(item.orderedQuantity - item.receivedQuantity)}</td>
                        <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontFamily: "monospace" }}>{formatCurrency(item.unitCost)}</td>
                        <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontFamily: "monospace" }}>{formatCurrency(item.orderedQuantity * item.unitCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={4} style={{ padding: "var(--spacing-md)", textAlign: "right", fontWeight: "600" }}>Total:</td>
                      <td style={{ padding: "var(--spacing-md)", textAlign: "right", fontWeight: "700", fontFamily: "monospace" }}>{formatCurrency(viewOrder.totalValue)}</td>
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

export default PurchaseOrders;
