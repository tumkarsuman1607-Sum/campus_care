import type { NextFunction, Request, Response } from 'express';
import type { UserProfile, UserRole } from '../../types/portal.js';
import { db } from '../db.js';
import { verifySessionToken } from '../utils/crypto.js';

export interface AuthenticatedRequest extends Request {
  user?: UserProfile;
}

interface UserRow {
  id: number;
  usn: string | null;
  full_name: string;
  department: string;
  email: string;
  role: UserRole;
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  const row = db
    .prepare(
      'SELECT id, usn, full_name, department, email, role FROM users WHERE id = ? AND role = ?'
    )
    .get(payload.userId, payload.role) as UserRow | undefined;

  if (!row) {
    res.status(401).json({ error: 'Account not found. Please sign in again.' });
    return;
  }

  req.user = {
    id: row.id,
    usn: row.usn,
    fullName: row.full_name,
    department: row.department,
    email: row.email,
    role: row.role,
  };
  next();
}

export function requireRole(role: UserRole) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (req.user.role !== role) {
      res.status(403).json({ error: 'Access denied for this role.' });
      return;
    }
    next();
  };
}
