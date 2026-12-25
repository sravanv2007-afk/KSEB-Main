const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function getToken() {
  return localStorage.getItem('kseb_token') || '';
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('kseb_token', token);
  } else {
    localStorage.removeItem('kseb_token');
  }
}

export function resolveAssetUrl(assetPath) {
  if (!assetPath) return null;
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  return `${API_BASE}${assetPath}`;
}

async function request(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      (typeof payload === 'object' && payload?.error) ||
      `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return payload;
}

export const api = {
  // Auth
  register: (data) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  me: () => request('/api/auth/me'),

  // Section Offices
  listSectionOffices: () => request('/api/section-offices'),
  listOfficeMembers: (sectionOfficeId = '') =>
    request(
      `/api/section-offices/members${
        sectionOfficeId ? `?section_office_id=${encodeURIComponent(sectionOfficeId)}` : ''
      }`
    ),

  // Complaints
  listComplaints: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) qs.set(k, v);
    });
    const query = qs.toString();
    return request(`/api/complaints${query ? `?${query}` : ''}`);
  },
  getComplaint: (id) => request(`/api/complaints/${id}`),
  createComplaint: (formData) =>
    request('/api/complaints', { method: 'POST', body: formData }),
  assignComplaint: (id, data) =>
    request(`/api/complaints/${id}/assign`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  acceptJob: (id, remark) =>
    request(`/api/complaints/${id}/accept`, {
      method: 'POST',
      body: JSON.stringify({ remark }),
    }),
  updateComplaintStatus: (id, data) =>
    request(`/api/complaints/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Technicians
  listTechnicians: () => request('/api/technicians'),

  // Notifications
  listNotifications: (limit = 30) => request(`/api/notifications?limit=${limit}`),

  // Admin Reports
  getSummaryReport: () => request('/api/reports/summary'),

  // Admin User Management
  listUsers: (role = '') =>
    request(`/api/users${role ? `?role=${encodeURIComponent(role)}` : ''}`),
  createUser: (data) =>
    request('/api/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id, data) =>
    request(`/api/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
};
