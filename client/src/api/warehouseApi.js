import api from './axios';

export const warehouseApi = {
  getWarehouses: (params) => api.get('/warehouses', { params }),
  createWarehouse: (data) => api.post('/warehouses', data),
  getWarehouse: (id) => api.get(`/warehouses/${id}`),
  updateWarehouse: (id, data) => api.patch(`/warehouses/${id}`, data)
};
