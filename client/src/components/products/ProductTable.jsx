import { formatCurrency, formatNumber } from '../../utils/formatCurrency';
import StatusBadge from '../common/StatusBadge';
import Pagination from '../common/Pagination';

const ProductTable = ({ products, pagination, onPageChange, onSort, sortBy, sortOrder, loading, error }) => {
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
        Failed to load products
      </div>
    );
  }

  if (!products || products.length === 0) {
    return (
      <div style={{ padding: "var(--spacing-xl)", textAlign: "center", color: "var(--color-text-muted)" }}>
        No products found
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
                <button onClick={() => handleSort('name')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Name <SortIcon field="name" /></button>
              </th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                <button onClick={() => handleSort('sku')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>SKU <SortIcon field="sku" /></button>
              </th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>
                <button onClick={() => handleSort('category')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit" }}>Category <SortIcon field="category" /></button>
              </th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>
                <button onClick={() => handleSort('unitPrice')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit", justifyContent: "flex-end" }}>Unit Price <SortIcon field="unitPrice" /></button>
              </th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>
                <button onClick={() => handleSort('costPrice')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit", justifyContent: "flex-end" }}>Cost Price <SortIcon field="costPrice" /></button>
              </th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>
                <button onClick={() => handleSort('reorderLevel')} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-xs)", background: "none", border: "none", cursor: "pointer", color: "inherit", font: "inherit", justifyContent: "flex-end" }}>Reorder Level <SortIcon field="reorderLevel" /></button>
              </th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {products.map(product => (
              <tr key={product._id} style={{ borderBottom: "1px solid var(--color-border-light)" }}>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "500", color: "var(--color-text-primary)" }}>{product.name}</td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)", fontFamily: "monospace", fontSize: "var(--font-size-xs)" }}>{product.sku}</td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)" }}>{product.category}</td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>{formatCurrency(product.unitPrice)}</td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>{formatCurrency(product.costPrice)}</td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>{formatNumber(product.reorderLevel)}</td>
                <td style={{ padding: "var(--spacing-sm) var(--spacing-md)" }}>
                  <StatusBadge status={product.isActive ? 'active' : 'inactive'} size="sm" />
                </td>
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

export default ProductTable;
