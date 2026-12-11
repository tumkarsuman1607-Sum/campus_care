import type {
  ComplaintCategory,
  ComplaintPriority,
  ComplaintRecord,
  ComplaintStats,
  ComplaintStatus,
  UserProfile,
  UserRole,
} from '../types/portal';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, { ...options, headers });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;

  if (!response.ok) {
    const message =
      typeof data.error === 'string' ? data.error : 'Request failed. Please try again.';
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface AdminStatusResponse {
  needsSetup: boolean;
  adminEmail: string;
}

export function fetchAdminStatus(): Promise<AdminStatusResponse> {
  return requestJson<AdminStatusResponse>('/api/auth/admin-status');
}

export function setupInitialAdmin(payload: {
  email: string;
  fullName: string;
  password: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/admin-setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function registerStudentAccount(payload: {
  usn: string;
  fullName: string;
  department: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginAccount(payload: {
  identifier: string;
  password: string;
  role: UserRole;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function requestStudentPasswordReset(payload: {
  usn: string;
  department: string;
  email: string;
}): Promise<{ resetToken: string; expiresInMinutes: number }> {
  return requestJson<{ resetToken: string; expiresInMinutes: number }>(
    '/api/auth/forgot-password',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function confirmStudentPasswordReset(payload: {
  resetToken: string;
  newPassword: string;
}): Promise<{ message: string }> {
  return requestJson<{ message: string }>('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface ComplaintsListResponse {
  complaints: ComplaintRecord[];
  stats: ComplaintStats;
}

export function fetchStudentComplaints(token: string): Promise<ComplaintsListResponse> {
  return requestJson<ComplaintsListResponse>('/api/complaints/my', {}, token);
}

export function submitStudentComplaint(
  token: string,
  payload: {
    category: ComplaintCategory;
    title: string;
    description: string;
    priority: ComplaintPriority;
  }
): Promise<{ complaint: ComplaintRecord }> {
  return requestJson<{ complaint: ComplaintRecord }>(
    '/api/complaints',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export function fetchAdminComplaints(
  token: string,
  filters: {
    search?: string;
    category?: string;
    priority?: string;
    status?: string;
  }
): Promise<ComplaintsListResponse> {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.category?.trim()) params.set('category', filters.category.trim());
  if (filters.priority?.trim()) params.set('priority', filters.priority.trim());
  if (filters.status?.trim()) params.set('status', filters.status.trim());

  const query = params.toString();
  return requestJson<ComplaintsListResponse>(
    `/api/complaints/admin${query ? `?${query}` : ''}`,
    {},
    token
  );
}

export function updateAdminComplaint(
  token: string,
  complaintId: number,
  payload: {
    status: ComplaintStatus;
    adminRemarks: string;
  }
): Promise<{ complaint: ComplaintRecord }> {
  return requestJson<{ complaint: ComplaintRecord }>(
    `/api/complaints/${complaintId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    token
  );
}
