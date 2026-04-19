// API Service - HTTP Client for Backend Communication
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

function getAuthToken(): string | null {
  return localStorage.getItem('auth_token');
}

async function fetchWithAuth<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getAuthToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.message || `HTTP ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

// Auth API
export const authApi = {
  login: (data: { username: string; password: string; stationId?: string }) =>
    fetchWithAuth<any>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  logout: () => fetchWithAuth<any>('/auth/logout', { method: 'POST' }),
  getCurrentUser: () => fetchWithAuth<any>('/auth/me'),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    fetchWithAuth<any>('/auth/change-password', { method: 'POST', body: JSON.stringify(data) }),
  forgotPassword: (data: { username: string; email: string }) =>
    fetchWithAuth<any>('/auth/forgot-password', { method: 'POST', body: JSON.stringify(data) }),
};

// TrakCare API
export const trakcareApi = {
  getBabies: (params?: any) => {
    const query = new URLSearchParams(params).toString();
    return fetchWithAuth<any>(`/trakcare/babies${query ? '?' + query : ''}`);
  },
  getBabyByMrn: (mrn: string) => fetchWithAuth<any>(`/trakcare/babies/${mrn}`),
  getOrders: (params?: any) => {
    const query = new URLSearchParams(params).toString();
    return fetchWithAuth<any>(`/trakcare/orders${query ? '?' + query : ''}`);
  },
  getPatientOrders: (mrn: string, status?: string) => {
    const query = status ? `?status=${status}` : '';
    return fetchWithAuth<any>(`/trakcare/patients/${mrn}/orders${query}`);
  },
  checkHealth: () => fetchWithAuth<any>('/trakcare/health'),
};

// Milk API
export const milkApi = {
  getInventory: (params?: any) => {
    const query = new URLSearchParams(params).toString();
    return fetchWithAuth<any>(`/milk${query ? '?' + query : ''}`);
  },
  collect: (data: any) => fetchWithAuth<any>('/milk/collect', { method: 'POST', body: JSON.stringify(data) }),
  getById: (id: string) => fetchWithAuth<any>(`/milk/${id}`),
  getByBarcode: (barcode: string) => fetchWithAuth<any>(`/milk/barcode/${barcode}`),
  reserve: (id: string, patientMrn: string) =>
    fetchWithAuth<any>(`/milk/${id}/reserve`, { method: 'POST', body: JSON.stringify({ patientMrn }) }),
  transfer: (id: string, data: any) =>
    fetchWithAuth<any>(`/milk/${id}/transfer`, { method: 'POST', body: JSON.stringify(data) }),
  discard: (id: string, data: any) =>
    fetchWithAuth<any>(`/milk/${id}/discard`, { method: 'POST', body: JSON.stringify(data) }),
  getStats: () => fetchWithAuth<any>('/milk/stats'),
};

// Inventory API
export const inventoryApi = {
  getStorageUnits: () => fetchWithAuth<any>('/inventory/storage-units'),
  createStorageUnit: (data: any) =>
    fetchWithAuth<any>('/inventory/storage-units', { method: 'POST', body: JSON.stringify(data) }),
  getAlerts: () => fetchWithAuth<any>('/inventory/alerts'),
  getStats: () => fetchWithAuth<any>('/inventory/stats'),
};

// Users API
export const usersApi = {
  getUsers: (params?: any) => {
    // Filter out undefined/null values to prevent "undefined" strings in query
    const filteredParams: Record<string, string> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          filteredParams[key] = String(value);
        }
      });
    }
    const query = new URLSearchParams(filteredParams).toString();
    return fetchWithAuth<any>(`/users${query ? '?' + query : ''}`);
  },
  getUser: (id: string) => fetchWithAuth<any>(`/users/${id}`),
  createUser: (data: any) => fetchWithAuth<any>('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: string, data: any) =>
    fetchWithAuth<any>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateUserStatus: (id: string, data: any) =>
    fetchWithAuth<any>(`/users/${id}/status`, { method: 'PUT', body: JSON.stringify(data) }),
  assignStations: (id: string, data: any) =>
    fetchWithAuth<any>(`/users/${id}/stations`, { method: 'PUT', body: JSON.stringify(data) }),
  resetPassword: (id: string, data: any) =>
    fetchWithAuth<any>(`/users/${id}/reset-password`, { method: 'POST', body: JSON.stringify(data) }),
  getStations: () => fetchWithAuth<any>('/users/stations/all'),
  createStation: (data: any) =>
    fetchWithAuth<any>('/users/stations', { method: 'POST', body: JSON.stringify(data) }),
};

// Discard Reasons API
export const discardReasonsApi = {
  getAll: (includeInactive?: boolean) =>
    fetchWithAuth<any>(`/discard-reasons${includeInactive ? '?includeInactive=true' : ''}`),
  getById: (id: string) => fetchWithAuth<any>(`/discard-reasons/${id}`),
  create: (data: any) => fetchWithAuth<any>('/discard-reasons', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: any) =>
    fetchWithAuth<any>(`/discard-reasons/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) => fetchWithAuth<any>(`/discard-reasons/${id}`, { method: 'DELETE' }),
};

// Audit API
export const auditApi = {
  getLogs: (params?: any) => {
    const query = new URLSearchParams(params).toString();
    return fetchWithAuth<any>(`/audit${query ? '?' + query : ''}`);
  },
  log: (data: any) => fetchWithAuth<any>('/audit/log', { method: 'POST', body: JSON.stringify(data) }),
};

// Feeding API
export const feedingApi = {
  getAdministrations: (params?: any) => {
    const query = new URLSearchParams(params).toString();
    return fetchWithAuth<any>(`/feeding${query ? '?' + query : ''}`);
  },
  administer: (data: any) =>
    fetchWithAuth<any>('/feeding/administer', { method: 'POST', body: JSON.stringify(data) }),
  verify: (id: string) => fetchWithAuth<any>(`/feeding/${id}/verify`, { method: 'POST' }),
};

export default { auth: authApi, trakcare: trakcareApi, milk: milkApi, inventory: inventoryApi, users: usersApi, discardReasons: discardReasonsApi, audit: auditApi, feeding: feedingApi };
