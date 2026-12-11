export type UserRole = 'student' | 'admin';

export type ComplaintCategory =
  | 'Academics'
  | 'Hostel'
  | 'Lab/Wi-Fi'
  | 'Infrastructure'
  | 'Ragging/Safety'
  | 'Other';

export type ComplaintPriority = 'Low' | 'Medium' | 'High';

export type ComplaintStatus = 'Pending' | 'In Progress' | 'Resolved';

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Academics',
  'Hostel',
  'Lab/Wi-Fi',
  'Infrastructure',
  'Ragging/Safety',
  'Other',
];

export const COMPLAINT_PRIORITIES: ComplaintPriority[] = ['Low', 'Medium', 'High'];

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Pending',
  'In Progress',
  'Resolved',
];

export const DEPARTMENTS: string[] = [
  'CSE',
  'ISE',
  'ECE',
  'EEE',
  'ME',
  'CV',
  'AI & ML',
  'Data Science',
];

export interface UserProfile {
  id: number;
  usn: string | null;
  fullName: string;
  department: string;
  email: string;
  role: UserRole;
}

export interface ComplaintRecord {
  id: number;
  ticketCode: string;
  studentId: number;
  studentName?: string;
  studentUsn?: string | null;
  studentDepartment?: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  adminRemarks: string;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintStats {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
}
