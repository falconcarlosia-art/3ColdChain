import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
};

export const unitsAPI = {
  getAll: () => api.get('/units'),
  getHistory: (id: string, hours = 24) =>
    api.get(`/units/${id}/history?hours=${hours}`),
  getGPS: (id: string, hours = 8) =>
    api.get(`/units/${id}/gps?hours=${hours}`),
};

export const warehousesAPI = {
  getAll: () => api.get('/warehouses'),
  getRoomHistory: (warehouseId: string, roomId: string, hours = 24) =>
    api.get(`/warehouses/${warehouseId}/rooms/${roomId}/history?hours=${hours}`),
  getRoomHeatmap: (warehouseId: string, roomId: string) =>
    api.get(`/warehouses/${warehouseId}/rooms/${roomId}/heatmap`),
};

export const alertsAPI = {
  getAll: (status = 'active', limit = 50) =>
    api.get(`/alerts?status=${status}&limit=${limit}`),
  getStats: () => api.get('/alerts/stats'),
  acknowledge: (id: number) => api.post(`/alerts/${id}/acknowledge`),
  resolve: (id: number) => api.post(`/alerts/${id}/resolve`),
};

export const excursionsAPI = {
  getAll: (resolved?: boolean) =>
    api.get(`/excursions${resolved !== undefined ? `?resolved=${resolved}` : ''}`),
  update: (id: number, data: { corrective_action: string }) =>
    api.patch(`/excursions/${id}`, data),
};

export const reportsAPI = {
  getDaily: (date?: string) =>
    api.get(`/reports/daily${date ? `?date=${date}` : ''}`),
  getKPIs: () => api.get('/reports/kpis'),
};
