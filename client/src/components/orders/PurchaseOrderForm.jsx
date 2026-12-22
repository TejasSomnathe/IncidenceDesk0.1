import { useState, useEffect } from 'react';
import { purchaseOrderApi } from '../../api/purchaseOrderApi';
import { supplierApi } from '../../api/supplierApi';
import { warehouseApi } from '../../api/warehouseApi';
import { productApi } from '../../api/productApi';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';
import Modal from '../common/Modal';
import { formatCurrency } from '../../utils/formatCurrency';

const PurchaseOrderForm = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  const [formData, setFormData] = useState({
    supplier: '',
    warehouse: '',
    notes: '',
    items: [{ product: '', orderedQuantity: '', unitCost: '' }]
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const isEditing = !!initialData;

  useEffect(() => {
    loadSuppliers();
    loadWarehouses();
    loadProducts();
  }, []);

  const loadSuppliers = async () => {
    try {
      const res = await supplierApi.getSuppliers({ isActive: 'true' });
      setSuppliers(res.data.suppliers);
    } catch (e) { console.error(e); }
  };

  const loadWarehouses = async () => {
    try {
      const res = await warehouseApi.getWarehouses({ isActive: 'true' });
      setWarehouses(res.data.warehouses);
    } catch (e) { console.error(e); }
  };

  const loadProducts = async () => {
    try {
      const res = await productApi.getProducts({ isActive: 'true' });
      setProducts(res.data.products);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (initialData) {
      setFormData({
        supplier: initialData.supplier?._id || initialData.supplier || '',
        warehouse: initialData.warehouse?._id || initialData.warehouse || '',
        notes: initialData.notes || '',
        items: initialData.items?.map(item => ({
          product: item.product?._id || item.product,
          orderedQuantity: item.orderedQuantity,
          unitCost: item.unitCost
        })) || [{ product: '', orderedQuantity: '', unitCost: '' }]
      });
    }
  }, [initialData, isOpen]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleItemChange = (index, field, value) => {
    setFormData(prev => {
      const newItems = [...prev.items];
      newItems[index] = { ...newItems[index], [field]: value };
      return { ...prev, items: newItems };
    });
  };

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { product: '', orderedQuantity: '', unitCost: '' }]
    }));
  };

  const removeItem = (index) => {
    if (formData.items.length <= 1) return;
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const calculateTotal = () => {
    return formData.items.reduce((sum, item) => {
      const qty = parseInt(item.orderedQuantity) || 0;
      const cost = parseFloat(item.unitCost) || 0;
      return sum + qty * cost;
    }, 0);
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.supplier) newErrors.supplier = 'Supplier is required';
    if (!formData.warehouse) newErrors.warehouse = 'Warehouse is required';
    if (formData.items.length === 0) newErrors.items = 'At least one item is required';

    formData.items.forEach((item, i) => {
      if (!item.product) newErrors[`item${i}product`] = 'Product is required';
      if (!item.orderedQuantity || parseInt(item.orderedQuantity) < 1) newErrors[`item${i}qty`] = 'Quantity must be positive';
      if (item.unitCost === '' || parseFloat(item.unitCost) < 0) newErrors[`item${i}cost`] = 'Unit cost must be non-negative';
    });

    const productIds = formData.items.map(i => i.product).filter(Boolean);
    if (new Set(productIds).size !== productIds.length) {
      newErrors.duplicate = 'Duplicate products not allowed';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const payload = {
        supplier: formData.supplier,
        warehouse: formData.warehouse,
        notes: formData.notes.trim(),
        items: formData.items.map(item => ({
          product: item.product,
          orderedQuantity: parseInt(item.orderedQuantity),
          unitCost: parseFloat(item.unitCost)
        }))
      };

      if (isEditing) {
        await purchaseOrderApi.updatePurchaseOrder(initialData._id, payload);
      } else {
        await purchaseOrderApi.createPurchaseOrder(payload);
      }
      onClose();
      onSuccess?.();
    } catch (error) {
      const message = error.response?.data?.error?.message || 'Failed to save purchase order';
      setErrors({ submit: message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Purchase Order' : 'Create Purchase Order'}
      size="lg"
    >
      <form onSubmit={handleSubmit}>
        <div style={{ display: "grid", gap: "var(--spacing-md)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-md)" }}>
            <Select
              label="Supplier"
              options={suppliers.map(s => ({ value: s._id, label: s.name }))}
              value={formData.supplier}
              onChange={(e) => handleChange('supplier', e.target.value)}
              error={errors.supplier}
              required
            />
            <Select
              label="Warehouse"
              options={warehouses.map(w => ({ value: w._id, label: `${w.name} (${w.code})` }))}
              value={formData.warehouse}
              onChange={(e) => handleChange('warehouse', e.target.value)}
              error={errors.warehouse}
              required
            />
          </div>

          <div style={{ border: "1px solid var(--color-border-light)", borderRadius: "var(--radius-md)", overflow: "hidden" }}>
            <div style={{ padding: "var(--spacing-md)", background: "var(--color-bg-tertiary)", borderBottom: "1px solid var(--color-border-light)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4 style={{ fontSize: "var(--font-size-base)", fontWeight: "600" }}>Order Items</h4>
              <Button variant="ghost" size="sm" type="button" onClick={addItem}>+ Add Item</Button>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--font-size-sm)" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--color-border-light)", textAlign: "left" }}>
                    <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)" }}>Product</th>
                    <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Qty</th>
                    <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Unit Cost</th>
                    <th style={{ padding: "var(--spacing-sm) var(--spacing-md)", fontWeight: "600", color: "var(--color-text-secondary)", textAlign: "right" }}>Line Total</th>
                    <th style={{ padding: "var(--spacing-sm) var(--spacing-md)" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {formData.items.map((item, index) => (
                    <tr key={index} style={{ borderBottom: "1px solid var(--color-border-light)" }}>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)" }}>
                        <Select
                          options={products.map(p => ({ value: p._id, label: `${p.name} (${p.sku})` }))}
                          value={item.product}
                          onChange={(e) => handleItemChange(index, 'product', e.target.value)}
                          error={errors[`item${index}product`]}
                          style={{ width: "100%", minWidth: "200px" }}
                        />
                      </td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>
                        <input
                          type="number"
                          min="1"
                          value={item.orderedQuantity}
                          onChange={(e) => handleItemChange(index, 'orderedQuantity', e.target.value)}
                          style="width: 80px; padding: 8px 10px; border: 1px solid {errors[`item${index}qty`] ? 'var(--color-danger)' : 'var(--color-border-medium)'}; border-radius: var(--radius-sm); text-align: right;"
                        />
                        {errors[`item${index}qty`] && <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-danger)", marginTop: "2px" }}>{errors[`item${index}qty`]}</div>}
                      </td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unitCost}
                          onChange={(e) => handleItemChange(index, 'unitCost', e.target.value)}
                          style="width: 100px; padding: 8px 10px; border: 1px solid {errors[`item${index}cost`] ? 'var(--color-danger)' : 'var(--color-border-medium)'}; border-radius: var(--radius-sm); text-align: right;"
                        />
                        {errors[`item${index}cost`] && <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-danger)", marginTop: "2px" }}>{errors[`item${index}cost`]}</div>}
                      </td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right", fontWeight: "500", fontFamily: "monospace" }}>
                        {formatCurrency((parseInt(item.orderedQuantity) || 0) * (parseFloat(item.unitCost) || 0))}
                      </td>
                      <td style={{ padding: "var(--spacing-sm) var(--spacing-md)", textAlign: "right" }}>
                        <Button variant="ghost" size="sm" type="button" onClick={() => removeItem(index)} style={{ color: "var(--color-danger)" }}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} style={{ padding: "var(--spacing-md)", textAlign: "right", fontWeight: "600" }}>Total:</td>
                    <td style={{ padding: "var(--spacing-md)", textAlign: "right", fontWeight: "700", fontFamily: "monospace", fontSize: "var(--font-size-lg)" }}>{formatCurrency(calculateTotal())}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {errors.duplicate && <div style={{ color: "var(--color-danger)", fontSize: "var(--font-size-sm)" }}>{errors.duplicate}</div>}
          {errors.items && <div style={{ color: "var(--color-danger)", fontSize: "var(--font-size-sm)" }}>{errors.items}</div>}

          <div className="form-field">
            <label style={{ display: "block", marginBottom: "var(--spacing-xs)", fontSize: "var(--font-size-sm)", fontWeight: "500" }}>Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              rows={3}
              style={{ width: "100%", padding: "10px 12px", fontSize: "var(--font-size-base)", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-md)", background: "var(--color-bg-primary)", color: "var(--color-text-primary)", resize: "vertical", fontFamily: "inherit" }}
              placeholder="Optional notes"
            />
          </div>

          {errors.submit && (
            <div style={{ padding: "var(--spacing-sm)", background: "#fff5f5", border: "1px solid #fc8181", borderRadius: "var(--radius-md)", color: "var(--color-danger)", fontSize: "var(--font-size-sm)" }}>
              {errors.submit}
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: "var(--spacing-sm)", justifyContent: "flex-end", marginTop: "var(--spacing-lg)" }}>
          <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button variant="primary" type="submit" loading={loading}>
            {isEditing ? 'Update Order' : 'Create Order'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default PurchaseOrderForm;
