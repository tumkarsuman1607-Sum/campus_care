import type { Response } from 'express';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  type ComplaintCategory,
  type ComplaintPriority,
  type ComplaintRecord,
  type ComplaintStats,
  type ComplaintStatus,
} from '../../types/portal.js';
import { db } from '../db.js';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';

interface ComplaintJoinRow {
  id: number;
  ticket_code: string;
  student_id: number;
  student_name: string;
  student_usn: string | null;
  student_department: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  admin_remarks: string;
  created_at: string;
  updated_at: string;
}

function mapComplaint(row: ComplaintJoinRow): ComplaintRecord {
  return {
    id: row.id,
    ticketCode: row.ticket_code,
    studentId: row.student_id,
    studentName: row.student_name,
    studentUsn: row.student_usn,
    studentDepartment: row.student_department,
    category: row.category,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    adminRemarks: row.admin_remarks,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function computeStats(rows: Array<{ status: ComplaintStatus }>): ComplaintStats {
  let pending = 0;
  let inProgress = 0;
  let resolved = 0;

  for (const row of rows) {
    if (row.status === 'Pending') pending += 1;
    else if (row.status === 'In Progress') inProgress += 1;
    else if (row.status === 'Resolved') resolved += 1;
  }

  return {
    total: rows.length,
    pending,
    inProgress,
    resolved,
  };
}

export function getStudentComplaints(req: AuthenticatedRequest, res: Response): void {
  const studentId = req.user!.id;
  const rows = db
    .prepare(
      `SELECT
        c.id, c.ticket_code, c.student_id,
        u.full_name AS student_name, u.usn AS student_usn, u.department AS student_department,
        c.category, c.title, c.description, c.priority, c.status, c.admin_remarks,
        c.created_at, c.updated_at
       FROM complaints c
       JOIN users u ON u.id = c.student_id
       WHERE c.student_id = ?
       ORDER BY c.created_at DESC, c.id DESC`
    )
    .all(studentId) as unknown as ComplaintJoinRow[];

  res.json({
    complaints: rows.map(mapComplaint),
    stats: computeStats(rows),
  });
}

export function createComplaint(req: AuthenticatedRequest, res: Response): void {
  const studentId = req.user!.id;
  const { category, title, description, priority } = req.body as {
    category?: string;
    title?: string;
    description?: string;
    priority?: string;
  };

  if (!category || !COMPLAINT_CATEGORIES.includes(category as ComplaintCategory)) {
    res.status(400).json({ error: 'Please select a valid complaint category.' });
    return;
  }

  if (!priority || !COMPLAINT_PRIORITIES.includes(priority as ComplaintPriority)) {
    res.status(400).json({ error: 'Please select a valid priority level.' });
    return;
  }

  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanDescription = typeof description === 'string' ? description.trim() : '';

  if (cleanTitle.length < 5 || cleanTitle.length > 150) {
    res.status(400).json({
      error: 'Complaint title must be between 5 and 150 characters.',
    });
    return;
  }

  if (cleanDescription.length < 15 || cleanDescription.length > 2000) {
    res.status(400).json({
      error: 'Please provide a clear description (15 to 2000 characters).',
    });
    return;
  }

  const maxRow = db
    .prepare('SELECT COALESCE(MAX(id), 0) AS max_id FROM complaints')
    .get() as { max_id: number };
  const nextNumber = maxRow.max_id + 1;
  const year = new Date().getFullYear();
  const ticketCode = `CMP-${year}-${String(nextNumber).padStart(3, '0')}`;

  const insertResult = db
    .prepare(
      `INSERT INTO complaints (ticket_code, student_id, category, title, description, priority, status, admin_remarks)
       VALUES (?, ?, ?, ?, ?, ?, 'Pending', '')`
    )
    .run(ticketCode, studentId, category, cleanTitle, cleanDescription, priority);

  const created = db
    .prepare(
      `SELECT
        c.id, c.ticket_code, c.student_id,
        u.full_name AS student_name, u.usn AS student_usn, u.department AS student_department,
        c.category, c.title, c.description, c.priority, c.status, c.admin_remarks,
        c.created_at, c.updated_at
       FROM complaints c
       JOIN users u ON u.id = c.student_id
       WHERE c.id = ?`
    )
    .get(insertResult.lastInsertRowid) as unknown as ComplaintJoinRow;

  res.status(201).json({ complaint: mapComplaint(created) });
}

export function getAdminComplaints(req: AuthenticatedRequest, res: Response): void {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const priority = typeof req.query.priority === 'string' ? req.query.priority.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

  const allStatusRows = db
    .prepare('SELECT status FROM complaints')
    .all() as unknown as Array<{ status: ComplaintStatus }>;
  const overallStats = computeStats(allStatusRows);

  const conditions: string[] = [];
  const params: Array<string> = [];

  if (category && COMPLAINT_CATEGORIES.includes(category as ComplaintCategory)) {
    conditions.push('c.category = ?');
    params.push(category);
  }

  if (priority && COMPLAINT_PRIORITIES.includes(priority as ComplaintPriority)) {
    conditions.push('c.priority = ?');
    params.push(priority);
  }

  if (status && COMPLAINT_STATUSES.includes(status as ComplaintStatus)) {
    conditions.push('c.status = ?');
    params.push(status);
  }

  if (search) {
    const escapedSearch = search.replace(/[\\%_]/g, '\\$&');
    const pattern = `%${escapedSearch}%`;
    conditions.push(
      "(c.ticket_code LIKE ? ESCAPE '\\' OR c.title LIKE ? ESCAPE '\\' OR c.description LIKE ? ESCAPE '\\' OR u.full_name LIKE ? ESCAPE '\\' OR COALESCE(u.usn, '') LIKE ? ESCAPE '\\')"
    );
    params.push(pattern, pattern, pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT
        c.id, c.ticket_code, c.student_id,
        u.full_name AS student_name, u.usn AS student_usn, u.department AS student_department,
        c.category, c.title, c.description, c.priority, c.status, c.admin_remarks,
        c.created_at, c.updated_at
       FROM complaints c
       JOIN users u ON u.id = c.student_id
       ${whereClause}
       ORDER BY
         CASE c.status WHEN 'Pending' THEN 1 WHEN 'In Progress' THEN 2 ELSE 3 END,
         CASE c.priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END,
         c.created_at DESC,
         c.id DESC`
    )
    .all(...params) as unknown as ComplaintJoinRow[];

  res.json({
    complaints: rows.map(mapComplaint),
    stats: overallStats,
  });
}

export function updateComplaintStatus(req: AuthenticatedRequest, res: Response): void {
  const complaintId = Number(req.params.id);
  if (!Number.isInteger(complaintId) || complaintId <= 0) {
    res.status(400).json({ error: 'Invalid complaint identifier.' });
    return;
  }

  const { status, adminRemarks } = req.body as {
    status?: string;
    adminRemarks?: string;
  };

  if (!status || !COMPLAINT_STATUSES.includes(status as ComplaintStatus)) {
    res.status(400).json({ error: 'Invalid complaint status selected.' });
    return;
  }

  const cleanRemarks = typeof adminRemarks === 'string' ? adminRemarks.trim() : '';
  if (cleanRemarks.length > 1000) {
    res.status(400).json({ error: 'Remarks cannot exceed 1000 characters.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM complaints WHERE id = ?')
    .get(complaintId);
  if (!existing) {
    res.status(404).json({ error: 'Complaint record not found.' });
    return;
  }

  db.prepare(
    "UPDATE complaints SET status = ?, admin_remarks = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(status, cleanRemarks, complaintId);

  const updated = db
    .prepare(
      `SELECT
        c.id, c.ticket_code, c.student_id,
        u.full_name AS student_name, u.usn AS student_usn, u.department AS student_department,
        c.category, c.title, c.description, c.priority, c.status, c.admin_remarks,
        c.created_at, c.updated_at
       FROM complaints c
       JOIN users u ON u.id = c.student_id
       WHERE c.id = ?`
    )
    .get(complaintId) as unknown as ComplaintJoinRow;

  res.json({ complaint: mapComplaint(updated) });
}
