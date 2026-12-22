import api from './axios';

export const purchaseOrderApi = {
  getPurchaseOrders: (params) => api.get('/purchase-orders', { params }),
  createPurchaseOrder: (data) => api.post('/purchase-orders', data),
  getPurchaseOrder: (id) => api.get(`/purchase-orders/${id}`),
  updatePurchaseOrder: (id, data) => api.patch(`/purchase-orders/${id}`, data),
  placeOrder: (id) => api.post(`/purchase-orders/${id}/place`),
  receiveOrder: (id, data) => api.post(`/purchase-orders/${id}/receive`, data),
  cancelOrder: (id) => api.post(`/purchase-orders/${id}/cancel`)
};
