import api from './axios';

export const supplierApi = {
  getSuppliers: (params) => api.get('/suppliers', { params }),
  createSupplier: (data) => api.post('/suppliers', data),
  getSupplier: (id) => api.get(`/suppliers/${id}`),
  updateSupplier: (id, data) => api.patch(`/suppliers/${id}`, data)
};
