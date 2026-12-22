import { useState } from 'react';
import Button from '../common/Button';
import Select from '../common/Select';
import { formatCurrency } from '../../utils/formatCurrency';

const OrderItemsEditor = ({ items, products, onChange, readOnly = false, showPrice = true, priceKey = 'unitPrice' }) => {
  const [localItems, setLocalItems] = useState(items);

  const handleItemChange = (index, field, value) => {
    const newItems = [...localItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setLocalItems(newItems);
    onChange?.(newItems);
  };

  const addItem = () => {
    const newItems = [...localItems, { product: '', quantity: '', unitCost: '' }];
    setLocalItems(newItems);
    onChange?.(newItems);
  };

  const removeItem = (index) => {
    if (localItems.length <= 1) return;
    const newItems = localItems.filter((_, i) => i !== index);
    setLocalItems(newItems);
    onChange?.(newItems);
  };

  const calculateTotal = () => {
    return localItems.reduce((sum, item) => {
      const qty = parseInt(item.quantity || item.orderedQuantity) || 0;
      const price = parseFloat(item[priceKey] || item.unitCost || item.unitPrice) || 0;
      return sum + qty * price;
    }, 0);
  };

  return (
    <div style={{ border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-md)", overflow: "hidden" }}>
      <div style={{ padding: "var(--spacing-md)", background: "var(--color-bg-tertiary)", borderBottom: "1px solid var(--color-border-light)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h4 style={{ fontSize: "var(--font-size-base)", fontWeight: "600" }}>Order Items</h4>
        {!readOnly && (
          <Button variant="ghost" size="sm" type="button" onClick={addItem}>+ Add Item</Button>
        )}
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--color-border-light)", textAlign: "left" }}>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Product</th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Qty</th>
              {showPrice && (
                <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Unit Price</th>
              )}
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Line Total</th>
              <th style={{ padding: "var(--spacing-sm) var(--spacing-md)" }}></th>
            </tr>
          </thead>
          <tbody>
            {localItems.map((item, index) => {
              const product = products.find(p => p._id === (item.product || item.productId));
              const qty = parseInt(item.quantity || item.orderedQuantity) || 0;
              const price = parseFloat(item[priceKey] || item.unitCost || item.unitPrice) || (product?.unitPrice || 0);
              const lineTotal = qty * price;
              return (
                <tr key={index} style={{ borderBottom: "1px solid var(--color-border-light)" }}>
                  <td style={{ padding: "var(--spacing-sm) var(--spacing-md)" }}>
                    {!readOnly ? (
                      <Select
                        options={products.map(p => ({ value: p._id, label: `${p.name} (${p.sku})` }))}
                        value={item.product || item.productId || ''}
                        onChange={(e) => handleItemChange(index, 'product', e.target.value)}
                        style={{ width: "100%", minWidth: "200px" }}
                        disabled={readOnly}
                      />
                    ) : (
                      product ? `${product.name} (${product.sku})` : '—'
                    )}
                  </td>
                  <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>
                    {!readOnly ? (
                      <input
                        type="number"
                        min="1"
                        value={item.quantity || item.orderedQuantity || ''}
                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                        style={{ width: "80px", padding: "8px 10px", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-sm)", textAlign: "right" }}
                        disabled={readOnly}
                      />
                    ) : (
                      qty
                    )}
                  </td>
                  {showPrice && (
                    <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontFamily: "monospace" }}>
                      {product ? formatCurrency(product.unitPrice) : (item.unitPrice ? formatCurrency(item.unitPrice) : '—')}
                    </td>
                  )}
                  <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontWeight: "500", fontFamily: "monospace" }}>
                    {formatCurrency(lineTotal)}
                  </td>
                  <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>
                    {!readOnly && (
                      <Button variant="ghost" size="sm" type="button" onClick={() => removeItem(index)} style={{ color: "var(--color-danger)" }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={showPrice ? 3 : 2} style={{ padding: "var(--spacing-md)", textAlign: "right", fontWeight: "600" }}>Total:</td>
              <td style={{ padding: "var(--spacing-md)", textAlign: "right", fontWeight: "700", fontFamily: "monospace", fontSize: "var(--font-size-lg)" }}>{formatCurrency(calculateTotal())}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default OrderItemsEditor;
