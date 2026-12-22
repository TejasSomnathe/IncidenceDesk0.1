import { useState, useEffect } from 'react';
import { purchaseOrderApi } from '../../api/purchaseOrderApi';
import Button from '../common/Button';
import Modal from '../common/Modal';
import { formatNumber } from '../../utils/formatCurrency';

const ReceiveStockForm = ({ isOpen, onClose, onSuccess, purchaseOrder }) => {
  const [receiveItems, setReceiveItems] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (purchaseOrder?.items) {
      setReceiveItems(purchaseOrder.items.map(item => ({
        product: item.product?._id || item.product,
        productName: item.product?.name || 'Unknown',
        sku: item.product?.sku || '',
        orderedQuantity: item.orderedQuantity,
        receivedQuantity: item.receivedQuantity,
        remainingQuantity: (item.orderedQuantity || 0) - (item.receivedQuantity || 0),
        newQuantity: ''
      })).filter(item => item.remainingQuantity > 0));
    }
  }, [purchaseOrder]);

  const handleQuantityChange = (index, value) => {
    const numValue = value === '' ? '' : parseInt(value);
    const newItems = [...receiveItems];
    newItems[index] = { ...newItems[index], newQuantity: numValue };
    setReceiveItems(newItems);
    if (errors[`qty${index}`]) {
      setErrors(prev => ({ ...prev, [`qty${index}`]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};
    let hasValidItem = false;

    receiveItems.forEach((item, i) => {
      const qty = item.newQuantity;
      if (qty === '' || qty === null || isNaN(qty)) return;
      if (qty < 1) newErrors[`qty${i}`] = 'Quantity must be positive';
      else if (qty > item.remainingQuantity) newErrors[`qty${i}`] = `Cannot exceed remaining (${item.remainingQuantity})`;
      else hasValidItem = true;
    });

    if (!hasValidItem) newErrors.general = 'Enter at least one quantity to receive';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const items = receiveItems
        .filter(item => item.newQuantity !== '' && item.newQuantity !== null && !isNaN(item.newQuantity) && item.newQuantity > 0)
        .map(item => ({
          product: item.product,
          quantity: item.newQuantity
        }));

      await purchaseOrderApi.receiveOrder(purchaseOrder._id, { items });
      onClose();
      onSuccess?.();
    } catch (error) {
      const message = error.response?.data?.error?.message || 'Failed to receive stock';
      setErrors({ submit: message });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;
  if (!purchaseOrder || receiveItems.length === 0) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Receive Stock - ${purchaseOrder.purchaseOrderNumber}`}
      size="lg"
    >
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: "var(--spacing-md)" }}>
          <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-text-secondary)" }}>
            Supplier: <strong>{purchaseOrder.supplier?.name || 'Unknown'}</strong> |
            Warehouse: <strong>{purchaseOrder.warehouse?.name || 'Unknown'}</strong>
          </p>
        </div>

        <div style={{ overflowX: "auto", marginBottom: "var(--spacing-md)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid var(--color-border-light)", textAlign: "left" }}>
                <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Product</th>
                <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Ordered</th>
                <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Received</th>
                <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Remaining</th>
                <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Receive Now</th>
              </tr>
            </thead>
            <tbody>
              {receiveItems.map((item, index) => (
                <tr key={index} style={{ borderBottom: "1px solid var(--color-border-light)" }}>
                  <td style={{ padding: "var(--spacing-sm) var(--spacing-md)" }}>
                    <div style={{ fontWeight: "500" }}>{item.productName}</div>
                    <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-muted)", fontFamily: "monospace" }}>{item.sku}</div>
                  </td>
                  <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>{formatNumber(item.orderedQuantity)}</td>
                  <td style={{ padding: "var(--spacing-sm) var(--spacing.md)", textAlign: "right" }}>{formatNumber(item.receivedQuantity)}</td>
                  <td style={{ padding: "var(--spacing-sm) var(--spacing.md)", textAlign: "right", fontWeight: "500", color: "var(--color-warning)" }}>{formatNumber(item.remainingQuantity)}</td>
                  <td style={{ padding: "var(--spacing-sm) var(--spacing.md)", textAlign: "right" }}>
                    <input
                      type="number"
                      min="1"
                      max={item.remainingQuantity}
                      value={item.newQuantity}
                      onChange={(e) => handleQuantityChange(index, e.target.value)}
                      style="width: 100px; padding: 8px 10px; border: 1px solid {errors[`qty${index}`] ? 'var(--color-danger)' : 'var(--color-border-medium)'}; border-radius: var(--radius-sm); text-align: right;"
                      placeholder="Qty"
                    />
                    {errors[`qty${index}`] && <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-danger)", marginTop: "2px" }}>{errors[`qty${index}`]}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {errors.general && (
          <div style={{ padding: "var(--spacing-sm)", background: "#fff5f5", border: "1px solid #fc8181", borderRadius: "var(--radius-md)", color: "var(--color-danger)", fontSize: "var(--font-size-sm)", marginBottom: "var(--spacing-md)" }}>
            {errors.general}
          </div>
        )}
        {errors.submit && (
          <div style={{ padding: "var(--spacing-sm)", background: "#fff5f5", border: "1px solid #fc8181", borderRadius: "var(--radius-md)", color: "var(--color-danger)", fontSize: "var(--font-size-sm)", marginBottom: "var(--spacing-md)" }}>
            {errors.submit}
          </div>
        )}

        <div style={{ display: "flex", gap: "var(--spacing-sm)", justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button variant="success" type="submit" loading={loading}>Receive Stock</Button>
        </div>
      </form>
    </Modal>
  );
};

export default ReceiveStockForm;
