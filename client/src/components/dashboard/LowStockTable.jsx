import { formatNumber } from '../../utils/formatCurrency';
import StatusBadge from '../common/StatusBadge';

const LowStockTable = ({ items }) => {
  if (!items || items.length === 0) {
    return (
      <div style={{ padding: "var(--spacing-lg)", textAlign: "center", color: "var(--color-text-muted)" }}>
        No low stock items
      </div>
    );
  }

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
        <thead>
          <tr style={{ borderBottom: "2px solid var(--color-border-light)", textAlign: "left" }}>
            <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Product</th>
            <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>SKU</th>
            <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Warehouse</th>
            <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Available</th>
            <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Reorder</th>
            <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.slice(0, 10).map(item => (
            <tr key={`${item.productName}-${item.warehouseName}`} style={{ borderBottom: "1px solid var(--color-border-light)" }}>
              <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "500", color: "var(--color-text-primary)" }}>{item.productName}</td>
              <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)", fontFamily: "monospace" }}>{item.sku}</td>
              <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", color: "var(--color-text-secondary)" }}>{item.warehouseName}</td>
              <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontWeight: "500", color: "var(--color-text-primary)" }}>{formatNumber(item.availableQuantity)}</td>
              <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", color: "var(--color-text-secondary)" }}>{formatNumber(item.reorderLevel)}</td>
              <td style={{ padding: "var(--spacing-sm) var(--spacing-md)" }}>
                <StatusBadge status={item.availableQuantity <= item.reorderLevel ? 'LOW_STOCK' : 'OK'} size="sm" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default LowStockTable;
