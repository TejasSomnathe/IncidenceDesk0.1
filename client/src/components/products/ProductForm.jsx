import { useState, useEffect } from 'react';
import { productApi } from '../../api/productApi';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';
import Modal from '../common/Modal';

const ProductForm = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    description: '',
    category: '',
    unitPrice: '',
    costPrice: '',
    reorderLevel: 0,
    isActive: true
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const isEditing = !!initialData;

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        sku: initialData.sku || '',
        description: initialData.description || '',
        category: initialData.category || '',
        unitPrice: initialData.unitPrice || '',
        costPrice: initialData.costPrice || '',
        reorderLevel: initialData.reorderLevel || 0,
        isActive: initialData.isActive !== false
      });
      setErrors({});
    } else {
      setFormData({
        name: '',
        sku: '',
        description: '',
        category: '',
        unitPrice: '',
        costPrice: '',
        reorderLevel: 0,
        isActive: true
      });
      setErrors({});
    }
  }, [initialData, isOpen]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Product name is required';
    if (!formData.sku.trim()) newErrors.sku = 'SKU is required';
    if (!formData.category.trim()) newErrors.category = 'Category is required';
    if (formData.unitPrice === '' || parseFloat(formData.unitPrice) < 0) newErrors.unitPrice = 'Unit price must be non-negative';
    if (formData.costPrice === '' || parseFloat(formData.costPrice) < 0) newErrors.costPrice = 'Cost price must be non-negative';
    if (formData.reorderLevel < 0) newErrors.reorderLevel = 'Reorder level must be non-negative';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const payload = {
        name: formData.name.trim(),
        sku: formData.sku.trim().toUpperCase(),
        description: formData.description.trim(),
        category: formData.category.trim(),
        unitPrice: parseFloat(formData.unitPrice),
        costPrice: parseFloat(formData.costPrice),
        reorderLevel: parseInt(formData.reorderLevel),
        isActive: formData.isActive
      };

      if (isEditing) {
        await productApi.updateProduct(initialData._id, payload);
      } else {
        await productApi.createProduct(payload);
      }
      setFormData({ name: '', sku: '', description: '', category: '', unitPrice: '', costPrice: '', reorderLevel: 0, isActive: true });
      onClose();
      onSuccess?.();
    } catch (error) {
      const message = error.response?.data?.error?.message || 'Failed to save product';
      if (message.includes('SKU')) setErrors({ sku: message });
      else setErrors({ submit: message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Product' : 'Create Product'}
      size="md"
    >
      <form onSubmit={handleSubmit}>
        <div style={{ display: "grid", gap: "var(--spacing-md)" }}>
          <Input
            label="Product Name"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            error={errors.name}
            required
            placeholder="Enter product name"
          />
          <Input
            label="SKU"
            value={formData.sku}
            onChange={(e) => handleChange('sku', e.target.value.toUpperCase())}
            error={errors.sku}
            required
            placeholder="e.g., KB-WL-001"
            style={{ textTransform: "uppercase" }}
          />
          <Input
            label="Category"
            value={formData.category}
            onChange={(e) => handleChange('category', e.target.value)}
            error={errors.category}
            required
            placeholder="e.g., Electronics"
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-md)" }}>
            <Input
              label="Unit Price (₹)"
              type="number"
              step="0.01"
              min="0"
              value={formData.unitPrice}
              onChange={(e) => handleChange('unitPrice', e.target.value)}
              error={errors.unitPrice}
              required
              placeholder="0.00"
            />
            <Input
              label="Cost Price (₹)"
              type="number"
              step="0.01"
              min="0"
              value={formData.costPrice}
              onChange={(e) => handleChange('costPrice', e.target.value)}
              error={errors.costPrice}
              required
              placeholder="0.00"
            />
          </div>
          <Input
            label="Reorder Level"
            type="number"
            min="0"
            value={formData.reorderLevel}
            onChange={(e) => handleChange('reorderLevel', e.target.value)}
            error={errors.reorderLevel}
            required
            placeholder="Minimum stock level"
          />
          <div className="form-field" style={{ display: "flex", alignItems: "center", gap: "var(--spacing-sm)" }}>
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => handleChange('isActive', e.target.checked)}
              style={{ width: "18px", height: "18px", accentColor: "var(--color-primary)" }}
            />
            <label htmlFor="isActive" style={{ fontSize: "var(--font-size-sm)", fontWeight: "500", cursor: "pointer" }}>Active</label>
          </div>
          <div className="form-field">
            <label style={{ display: "block", marginBottom: "var(--spacing-xs)", fontSize: "var(--font-size-sm)", fontWeight: "500" }}>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              rows={3}
              style={{ width: "100%", padding: "10px 12px", fontSize: "var(--font-size-base)", border: "1px solid var(--color-border-medium)", borderRadius: "var(--radius-md)", background: "var(--color-bg-primary)", color: "var(--color-text-primary)", resize: "vertical", fontFamily: "inherit" }}
              placeholder="Optional description"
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
            {isEditing ? 'Update Product' : 'Create Product'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ProductForm;
