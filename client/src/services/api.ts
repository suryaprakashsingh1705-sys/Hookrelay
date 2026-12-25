import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const PUBLIC_BASE_URL = API_URL.replace(/\/api\/?$/, '');

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hookrelay_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const csrf = readCookie('hookrelay_csrf');
  if (csrf && config.method && !['get', 'head', 'options'].includes(config.method.toLowerCase())) {
    config.headers['X-CSRF-Token'] = csrf;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('hookrelay_token')) {
      localStorage.removeItem('hookrelay_token');
      if (
        !window.location.pathname.startsWith('/login') &&
        !window.location.pathname.startsWith('/signup')
      ) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (data: { name: string; username?: string; email: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  updatePassword: (data: { currentPassword?: string; newPassword: string }) =>
    api.patch('/auth/password', data),
  googleStatus: () => api.get('/auth/google/status'),
  linkGoogle: () => api.post('/auth/link/google'),
  unlinkGoogle: () => api.delete('/auth/link/google'),
};

export const userApi = {
  getProfile: () => api.get('/users/me'),
  updateProfile: (data: Record<string, unknown>) => api.patch('/users/me', data),
  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append('image', file);
    return api.post('/users/me/avatar', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  removeAvatar: () => api.delete('/users/me/avatar'),
  getPreferences: () => api.get('/users/me/preferences'),
  updatePreferences: (data: {
    theme?: 'LIGHT' | 'DARK' | 'SYSTEM';
    notificationPreferences?: Record<string, boolean>;
  }) => api.patch('/users/me/preferences', data),
  completeOnboarding: () => api.post('/users/me/onboarding/complete'),
  deleteAccount: (data: { password?: string; confirmText: 'DELETE' }) =>
    api.delete('/users/me', { data }),
};

export const workspaceApi = {
  list: () => api.get('/workspaces'),
  create: (name: string) => api.post('/workspaces', { name }),
  get: (id: string) => api.get(`/workspaces/${id}`),
  update: (id: string, name: string) => api.put(`/workspaces/${id}`, { name }),
  delete: (id: string) => api.delete(`/workspaces/${id}`),
  listMembers: (id: string) => api.get(`/workspaces/${id}/members`),
  inviteMember: (id: string, data: { email: string; role: string }) =>
    api.post(`/workspaces/${id}/members`, data),
  updateMemberRole: (id: string, memberId: string, role: string) =>
    api.put(`/workspaces/${id}/members/${memberId}`, { role }),
  removeMember: (id: string, memberId: string) =>
    api.delete(`/workspaces/${id}/members/${memberId}`),
  listInvitations: (id: string) => api.get(`/workspaces/${id}/invitations`),
  revokeInvitation: (id: string, invitationId: string) =>
    api.delete(`/workspaces/${id}/invitations/${invitationId}`),
  listMyInvitations: () => api.get('/workspaces/invitations/pending'),
  respondInvitation: (invitationId: string, accept: boolean) =>
    api.post(`/workspaces/invitations/${invitationId}/respond`, { accept }),
};

export const projectApi = {
  list: (
    workspaceIdOrParams?:
      | string
      | {
          workspaceId?: string;
          status?: string;
          category?: string;
          search?: string;
          favoritesOnly?: boolean;
          sortBy?: string;
          sortOrder?: string;
          page?: number;
          limit?: number;
        }
  ) => {
    const params =
      typeof workspaceIdOrParams === 'string'
        ? { workspaceId: workspaceIdOrParams }
        : workspaceIdOrParams ?? {};
    return api.get('/projects', { params });
  },
  recent: (workspaceId?: string) =>
    api.get('/projects/recent', { params: workspaceId ? { workspaceId } : {} }),
  create: (data: {
    workspaceId: string;
    name: string;
    description?: string;
    category?: string;
  }) => api.post('/projects', data),
  get: (id: string) => api.get(`/projects/${id}`),
  update: (
    id: string,
    data: { name?: string; description?: string | null; category?: string }
  ) => api.patch(`/projects/${id}`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
  archive: (id: string) => api.post(`/projects/${id}/archive`),
  restore: (id: string) => api.post(`/projects/${id}/restore`),
  uploadImage: (id: string, file: File) => {
    const form = new FormData();
    form.append('image', file);
    return api.post(`/projects/${id}/image`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  removeImage: (id: string) => api.delete(`/projects/${id}/image`),
  favorite: (id: string) => api.post(`/projects/${id}/favorite`),
  unfavorite: (id: string) => api.delete(`/projects/${id}/favorite`),
};

export const endpointApi = {
  list: (params?: { projectId?: string; workspaceId?: string }) =>
    api.get('/endpoints', { params }),
  create: (data: {
    projectId: string;
    name: string;
    destinationUrl: string;
    isActive?: boolean;
    maxRetries?: number;
    retryDelay?: number;
    timeout?: number;
  }) => api.post('/endpoints', data),
  get: (id: string) => api.get(`/endpoints/${id}`),
  update: (
    id: string,
    data: {
      name?: string;
      destinationUrl?: string;
      isActive?: boolean;
      maxRetries?: number;
      retryDelay?: number;
      timeout?: number;
    }
  ) => api.put(`/endpoints/${id}`, data),
  delete: (id: string) => api.delete(`/endpoints/${id}`),
};

export const eventApi = {
  list: (params?: Record<string, string | number | undefined>) => api.get('/events', { params }),
  get: (id: string) => api.get(`/events/${id}`),
  getAttempts: (id: string) => api.get(`/events/${id}/attempts`),
  replay: (id: string) => api.post(`/events/${id}/replay`),
};

export const analyticsApi = {
  get: (params?: { workspaceId?: string; projectId?: string; startDate?: string; endDate?: string }) =>
    api.get('/analytics', { params }),
  exportCsv: (params?: {
    workspaceId?: string;
    projectId?: string;
    startDate?: string;
    endDate?: string;
  }) => api.get('/analytics/export', { params, responseType: 'blob' }),
};

export const notificationApi = {
  list: () => api.get('/notifications'),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  delete: (id: string) => api.delete(`/notifications/${id}`),
};

export const savedFilterApi = {
  list: (workspaceId: string) => api.get('/saved-filters', { params: { workspaceId } }),
  create: (data: { workspaceId: string; name: string; filterConfig: Record<string, string> }) =>
    api.post('/saved-filters', data),
  update: (id: string, data: { name?: string; filterConfig?: Record<string, string> }) =>
    api.patch(`/saved-filters/${id}`, data),
  delete: (id: string) => api.delete(`/saved-filters/${id}`),
};

export const activityApi = {
  list: (params?: { workspaceId?: string; projectId?: string; limit?: number }) =>
    api.get('/activity', { params }),
};

export const supportApi = {
  getPublicInfo: () => api.get('/support/public-info'),
  submitContact: (data: {
    name: string;
    email: string;
    contactNumber?: string;
    subject: string;
    message: string;
    website?: string;
  }) => api.post('/contact', data),
  listTickets: () => api.get('/support/tickets'),
  createTicket: (data: {
    subject: string;
    description: string;
    category?: string;
    priority?: string;
  }) => api.post('/support/tickets', data),
  getTicket: (id: string) => api.get(`/support/tickets/${id}`),
  replyTicket: (id: string, message: string) =>
    api.post(`/support/tickets/${id}/messages`, { message }),
  updateTicketStatus: (id: string, status: string) =>
    api.patch(`/support/tickets/${id}/status`, { status }),
  adminListTickets: () => api.get('/support/admin/tickets'),
  adminAssignTicket: (id: string, assignedToId: string | null) =>
    api.patch(`/support/admin/tickets/${id}/assign`, { assignedToId }),
  adminListContacts: () => api.get('/support/admin/contacts'),
  adminUpdateContactStatus: (id: string, status: string) =>
    api.patch(`/support/admin/contacts/${id}/status`, { status }),
};

export const healthApi = {
  check: () => api.get('/health'),
};
