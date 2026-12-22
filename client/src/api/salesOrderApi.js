import api from './axios';

export const salesOrderApi = {
  getSalesOrders: (params) => api.get('/sales-orders', { params }),
  createSalesOrder: (data) => api.post('/sales-orders', data),
  getSalesOrder: (id) => api.get(`/sales-orders/${id}`),
  updateSalesOrder: (id, data) => api.patch(`/sales-orders/${id}`, data),
  confirmOrder: (id) => api.post(`/sales-orders/${id}/confirm`),
  fulfillOrder: (id) => api.post(`/sales-orders/${id}/fulfill`),
  cancelOrder: (id) => api.post(`/sales-orders/${id}/cancel`)
};
