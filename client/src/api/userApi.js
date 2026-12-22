import api from './axios';

export const userApi = {
  getUsers: (params) => api.get('/users', { params }),
  createUser: (data) => api.post('/users', data),
  updateUser: (id, data) => api.patch(`/users/${id}`, data),
  toggleStatus: (id) => api.patch(`/users/${id}/toggle-status`)
};
