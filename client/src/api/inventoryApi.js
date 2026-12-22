import api from './axios';

export const inventoryApi = {
  getInventory: (params) => api.get('/inventory', { params }),
  getInventoryById: (id) => api.get(`/inventory/${id}`),
  adjustStock: (data) => api.post('/inventory/adjustments', data),
  getStockMovements: (params) => api.get('/inventory/movements', { params })
};
