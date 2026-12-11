import type {
  AdminProfile,
  AuthUser,
  Complaint,
  ComplaintHistoryItem,
  NotificationItem,
  StudentProfile,
} from '../types/cms';

const TOKEN_STORAGE_KEY = 'ucms_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string, rememberMe: boolean): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  if (rememberMe) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  getAdminSetupStatus: () => request<{ hasAdmin: boolean }>('/api/setup/admin-status'),

  setupFirstAdmin: (payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) =>
    request<{ token: string; user: AuthUser }>('/api/setup/first-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  registerStudent: (payload: {
    fullName: string;
    studentId: string;
    email: string;
    department: string;
    semester: string;
    phone: string;
    password: string;
    confirmPassword: string;
  }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/student/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loginStudent: (payload: { email: string; password: string; rememberMe: boolean }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/student/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loginAdmin: (payload: { email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => request<AuthUser>('/api/auth/me'),

  forgotPassword: (payload: { email: string; role: 'student' | 'admin' }) =>
    request<{ message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resetPassword: (payload: {
    email: string;
    role: 'student' | 'admin';
    code: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    request<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    request<{ message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStudentProfile: (payload: {
    fullName: string;
    department: string;
    semester: string;
    phone: string;
  }) =>
    request<{ profile: StudentProfile }>('/api/student/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateAdminProfile: (payload: { fullName: string }) =>
    request<{ profile: AdminProfile }>('/api/admin/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listComplaints: () => request<{ complaints: Complaint[] }>('/api/complaints'),

  getComplaintDetail: (complaintId: string) =>
    request<{ complaint: Complaint; history: ComplaintHistoryItem[] }>(
      `/api/complaints/${encodeURIComponent(complaintId)}`,
    ),

  submitComplaint: (payload: {
    title: string;
    category: string;
    subcategory: string;
    department: string;
    location: string;
    description: string;
    incidentDate: string;
    priority: string;
    attachment: { name: string; mimeType: string; base64: string } | null;
  }) =>
    request<{ complaint: Complaint }>('/api/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateComplaintStatus: (
    complaintId: string,
    payload: {
      status: string;
      adminRemarks: string;
      resolutionDetails: string;
      rejectionReason: string;
    },
  ) =>
    request<{ complaint: Complaint; history: ComplaintHistoryItem[] }>(
      `/api/complaints/${encodeURIComponent(complaintId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    ),

  listStudents: () => request<{ students: StudentProfile[] }>('/api/admin/students'),

  updateStudentAccountStatus: (uid: string, accountStatus: 'active' | 'deactivated') =>
    request<{ student: StudentProfile }>(`/api/admin/students/${encodeURIComponent(uid)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ accountStatus }),
    }),

  createAdmin: (payload: { fullName: string; email: string; password: string }) =>
    request<{ admin: AdminProfile }>('/api/admin/create-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listNotifications: () => request<{ notifications: NotificationItem[] }>('/api/notifications'),

  markNotificationRead: (notificationId: string) =>
    request<{ notification: NotificationItem }>(
      `/api/notifications/${encodeURIComponent(notificationId)}/read`,
      { method: 'PATCH' },
    ),

  markAllNotificationsRead: () =>
    request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),
};
