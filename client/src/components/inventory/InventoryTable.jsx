import { formatNumber, formatCurrency } from '../../utils/formatCurrency';
import StatusBadge from '../common/StatusBadge';
import Pagination from '../common/Pagination';

const InventoryTable = ({ inventory, pagination, onPageChange, onSort, sortBy, sortOrder, loading, error }) => {
  const handleSort = (field) => {
    if (sortBy === field) {
      onSort(field, sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      onSort(field, 'asc');
    }
  };

  const SortIcon = ({ field }) => {
    if (sortBy !== field) {
      return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ opacity: 0.3 }}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>;
    }
    return sortOrder === 'asc'
      ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="18 15 12 9 6 15" /></svg>
      : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>;
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", padding: "var(--spacing-xl)" }}>
        <div style={{ width: "32px", height: "32px", border: "3px solid var(--color-accent)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 1s linear infinite" }}></div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: "var(--spacing-lg)", textAlign: "center", color: "var(--color-danger)" }}>
        Failed to load inventory
      </div>
    );
  }

  if (!inventory || inventory.length === 0) {
    return (
      <div style={{ padding: "var(--spacing-xl)", textAlign: "center", color: "var(--color-text-muted)" }}>
        No inventory records found
      </div>
    );
  }

  return (
    <div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid var(--color-border-light)", textAlign: "left" }}>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                <button onClick={() => handleSort('productName')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Product <SortIcon field="productName" /></button>
              </th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                <button onClick={() => handleSort('sku')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>SKU <SortIcon field="sku" /></button>
              </th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                <button onClick={() => handleSort('warehouseName')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Warehouse <SortIcon field="warehouseName" /></button>
              </th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>
                <button onClick={() => handleSort('quantityOnHand')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit", justifyContent: "flex-end" }}>On Hand <SortIcon field="quantityOnHand" /></button>
              </th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>
                <button onClick={() => handleSort('quantityReserved')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit", justifyContent: "flex-end" }}>Reserved <SortIcon field="quantityReserved" /></button>
              </th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>
                <button onClick={() => handleSort('availableQuantity')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit", justifyContent: "flex-end" }}>Available <SortIcon field="availableQuantity" /></button>
              </th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Reorder</th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Status</th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Value</th>
            </tr>
          </thead>
          <tbody>
            {inventory.map(item => (
              <tr key={`${item.productName}-${item.warehouseName}`} style={{ borderBottom: "1px solid var(--color-border-light)" }}>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "500", color: "var(--color-text-primary)" }}>{item.productName}</td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)", fontFamily: "monospace", fontSize: "var(--font-size-xs)" }}>{item.sku}</td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)" }}>{item.warehouseName}</td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontWeight: "500" }}>{formatNumber(item.quantityOnHand)}</td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", color: "var(--color-text-secondary)" }}>{formatNumber(item.quantityReserved)}</td>
                <td style="padding: var(--spacing-sm) var(--spacing-md); text-align: right; font-weight: 600; color: {item.availableQuantity <= item.reorderLevel ? 'var(--color-warning)' : 'var(--color-text-primary)'};">
                  {formatNumber(item.availableQuantity)}
                </td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", color: "var(--color-text-secondary)" }}>{formatNumber(item.reorderLevel)}</td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)" }}>
                  <StatusBadge status={item.stockStatus} size="sm" />
                </td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontFamily: "monospace" }}>{formatCurrency(item.inventoryValue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination
        currentPage={pagination.page}
        totalPages={pagination.pages}
        totalItems={pagination.total}
        pageSize={pagination.limit}
        onPageChange={onPageChange}
      />
    </div>
  );
};

export default InventoryTable;
