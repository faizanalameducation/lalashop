import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data: any) => client.post('/auth/register', data),
  login: (data: any) => client.post('/auth/login', data),
  getProfile: () => client.get('/auth/me'),
  updateProfile: (data: any) => client.put('/auth/me', data),
  changePassword: (data: any) => client.post('/auth/change-password', data),
  logout: () => client.post('/auth/logout'),
};

// Products API
export const productsAPI = {
  getAll: (params?: any) => client.get('/products', { params }),
  getFeatured: () => client.get('/products/featured'),
  getById: (id: string) => client.get(`/products/${id}`),
  getRelated: (id: string) => client.get(`/products/${id}/related`),
  swipe: (id: string, action: 'right' | 'left' | 'up') =>
    client.post(`/products/${id}/swipe`, { action }),
  getCategories: () => client.get('/products/categories/all'),
};

// Orders API
export const ordersAPI = {
  create: (data: any) => client.post('/orders', data),
  getAll: (params?: any) => client.get('/orders', { params }),
  getById: (id: string) => client.get(`/orders/${id}`),
  cancel: (id: string) => client.put(`/orders/${id}/cancel`),
  track: (id: string) => client.get(`/orders/${id}/tracking`),
};

// Users API
export const usersAPI = {
  getById: (id: string) => client.get(`/users/${id}`),
  updateProfile: (data: any) => client.put('/users/profile', data),
  getWishlist: () => client.get('/users/wishlist/items'),
  getCart: () => client.get('/users/cart/items'),
};

// Admin API (requires admin role)
export const adminAPI = {
  dashboard: () => client.get('/admin/dashboard'),
  pendingAgents: () => client.get('/admin/agents/pending'),
  pendingProducts: () => client.get('/admin/products/pending'),
  swipeAgent: (agentId: string, action: string) =>
    client.post(`/admin/swipe/agent/${agentId}`, { action }),
  swipeProduct: (productId: string, action: string) =>
    client.post(`/admin/swipe/product/${productId}`, { action }),
  getAgents: (params?: any) => client.get('/admin/agents', { params }),
  getProducts: (params?: any) => client.get('/admin/products', { params }),
  updateAgentStatus: (agentId: string, status: string) =>
    client.put(`/admin/agent/${agentId}/status`, { status }),
  updateProductStatus: (productId: string, status: string) =>
    client.put(`/admin/product/${productId}/status`, { status }),
  getSwipeLogs: (params?: any) => client.get('/admin/swipe-logs', { params }),
};

// Agent API (requires agent role)
export const agentAPI = {
  status: () => client.get('/agent/status'),
  dashboard: () => client.get('/agent/dashboard'),
  createProduct: (formData: FormData) =>
    client.post('/agent/products', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getProducts: (params?: any) => client.get('/agent/products', { params }),
  updateProduct: (productId: string, formData: FormData) =>
    client.put(`/agent/products/${productId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteProduct: (productId: string) => client.delete(`/agent/products/${productId}`),
  getOrders: (params?: any) => client.get('/agent/orders', { params }),
  updateOrderStatus: (orderId: string, data: any) =>
    client.put(`/agent/orders/${orderId}/status`, data),
  getOrderDetails: (orderId: string) => client.get(`/agent/orders/${orderId}`),
  inventory: () => client.get('/agent/inventory'),
  updateStock: (productId: string, stock: number) =>
    client.put(`/agent/products/${productId}/stock`, { stock }),
};

export default client;