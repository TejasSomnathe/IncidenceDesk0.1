import { useState } from 'react';
import { inventoryApi } from '../../api/inventoryApi';
import { productApi } from '../../api/productApi';
import { warehouseApi } from '../../api/warehouseApi';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';
import Modal from '../common/Modal';

const StockAdjustmentForm = ({ isOpen, onClose, onSuccess, warehouseOptions = [], productOptions = [] }) => {
  const [formData, setFormData] = useState({
    warehouse: '',
    product: '',
    quantity: '',
    type: 'IN',
    reason: ''
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);

  const loadProducts = async () => {
    if (!formData.warehouse) return;
    try {
      const res = await productApi.getProducts({ isActive: 'true' });
      setProducts(res.data.products);
    } catch (e) {
      console.error('Failed to load products');
    }
  };

  const loadWarehouses = async () => {
    try {
      const res = await warehouseApi.getWarehouses({ isActive: 'true' });
      setWarehouses(res.data.warehouses);
    } catch (e) {
      console.error('Failed to load warehouses');
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.warehouse) newErrors.warehouse = 'Warehouse is required';
    if (!formData.product) newErrors.product = 'Product is required';
    if (!formData.quantity || parseInt(formData.quantity) < 1) newErrors.quantity = 'Quantity must be positive';
    if (!['IN', 'OUT'].includes(formData.type)) newErrors.type = 'Invalid adjustment type';
    if (!formData.reason.trim()) newErrors.reason = 'Reason is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await inventoryApi.adjustStock({
        warehouse: formData.warehouse,
        product: formData.product,
        quantity: parseInt(formData.quantity),
        type: formData.type,
        reason: formData.reason
      });
      setFormData({ warehouse: '', product: '', quantity: '', type: 'IN', reason: '' });
      onClose();
      onSuccess?.();
    } catch (error) {
      const message = error.response?.data?.error?.message || 'Failed to adjust stock';
      setErrors({ submit: message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Adjust Stock"
      size="md"
    >
      <form onSubmit={handleSubmit}>
        <div style={{ display: "grid", gap: "var(--spacing-md)" }}>
          <Select
            label="Warehouse"
            options={warehouses.map(w => ({ value: w._id, label: `${w.name} (${w.code})` }))}
            value={formData.warehouse}
            onChange={(e) => handleChange('warehouse', e.target.value)}
            error={errors.warehouse}
            required
          />
          <Select
            label="Product"
            options={products.map(p => ({ value: p._id, label: `${p.name} (${p.sku})` }))}
            value={formData.product}
            onChange={(e) => handleChange('product', e.target.value)}
            error={errors.product}
            required
          />
          <Input
            label="Quantity"
            type="number"
            min="1"
            value={formData.quantity}
            onChange={(e) => handleChange('quantity', e.target.value)}
            error={errors.quantity}
            required
          />
          <Select
            label="Adjustment Type"
            options={[
              { value: 'IN', label: 'Increase Stock (IN)' },
              { value: 'OUT', label: 'Decrease Stock (OUT)' }
            ]}
            value={formData.type}
            onChange={(e) => handleChange('type', e.target.value)}
            error={errors.type}
            required
          />
          <div className="form-field">
            <label style={{ display: "block", marginBottom: "var(--spacing-xs)", fontSize: "var(--font-size-sm)", fontWeight: "500" }}>Reason</label>
            <textarea
              value={formData.reason}
              onChange={(e) => handleChange('reason', e.target.value)}
              rows={3}
              style="
                width: 100%;
                padding: 10px 12px;
                font-size: var(--font-size-base);
                border: 1px solid {errors.reason ? 'var(--color-danger)' : 'var(--color-border-medium)'};
                border-radius: var(--radius-md);
                background: var(--color-bg-primary);
                color: var(--color-text-primary);
                resize: vertical;
                font-family: inherit;
              "
              required
            />
            {errors.reason && <p style={{ marginTop: "var(--spacing-xs)", fontSize: "var(--font-size-xs)", color: "var(--color-danger)" }}>{errors.reason}</p>}
          </div>
          {errors.submit && (
            <div style={{ padding: "var(--spacing-sm)", background: "#fff5f5", border: "1px solid #fc8181", borderRadius: "var(--radius-md)", color: "var(--color-danger)", fontSize: "var(--font-size-sm)" }}>
              {errors.submit}
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: "var(--spacing-sm)", justifyContent: "flex-end", marginTop: "var(--spacing-lg)" }}>
          <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button variant={formData.type === 'OUT' ? 'danger' : 'primary'} type="submit" loading={loading}>
            {formData.type === 'OUT' ? 'Decrease Stock' : 'Increase Stock'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default StockAdjustmentForm;
