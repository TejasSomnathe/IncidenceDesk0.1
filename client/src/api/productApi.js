import api from './axios';

export const productApi = {
  getProducts: (params) => api.get('/products', { params }),
  createProduct: (data) => api.post('/products', data),
  getProduct: (id) => api.get(`/products/${id}`),
  updateProduct: (id, data) => api.patch(`/products/${id}`, data)
};
