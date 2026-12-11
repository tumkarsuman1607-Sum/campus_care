import type { Request, Response } from 'express';
import { DEPARTMENTS, type UserProfile, type UserRole } from '../../types/portal.js';
import { db } from '../db.js';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import {
  generateResetToken,
  hashPassword,
  hashResetToken,
  signSessionToken,
  verifyEnvSecret,
  verifyPassword,
} from '../utils/crypto.js';

const resetAttemptStore = new Map<string, { count: number; resetAt: number }>();

function checkResetRateLimit(ipKey: string, maxAttempts = 8, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  for (const [key, entry] of resetAttemptStore.entries()) {
    if (entry.resetAt <= now) {
      resetAttemptStore.delete(key);
    }
  }
  const current = resetAttemptStore.get(ipKey);
  if (!current || current.resetAt <= now) {
    resetAttemptStore.set(ipKey, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= maxAttempts) {
    return false;
  }
  current.count += 1;
  return true;
}

interface DbUserRow {
  id: number;
  usn: string | null;
  full_name: string;
  department: string;
  email: string;
  password_hash: string | null;
  role: UserRole;
}

function mapUserProfile(row: DbUserRow): UserProfile {
  return {
    id: row.id,
    usn: row.usn,
    fullName: row.full_name,
    department: row.department,
    email: row.email,
    role: row.role,
  };
}

export function getAdminStatus(_req: Request, res: Response): void {
  const envAdminPassword = process.env.ADMIN_PASSWORD?.trim() || '';
  const adminRow = db
    .prepare("SELECT email, password_hash FROM users WHERE role = 'admin' LIMIT 1")
    .get() as { email: string; password_hash: string | null } | undefined;

  const isConfigured = Boolean(envAdminPassword || adminRow?.password_hash);
  res.json({
    needsSetup: !isConfigured,
    adminEmail:
      process.env.ADMIN_EMAIL?.trim().toLowerCase() ||
      adminRow?.email ||
      'admin@campus.edu',
  });
}

export function setupAdmin(req: Request, res: Response): void {
  const envAdminPassword = process.env.ADMIN_PASSWORD?.trim() || '';
  if (envAdminPassword) {
    res.status(403).json({
      error: 'Admin password is managed by server environment configuration.',
    });
    return;
  }

  const { email, fullName, password } = req.body as {
    email?: string;
    fullName?: string;
    password?: string;
  };

  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanName =
    typeof fullName === 'string' && fullName.trim().length >= 2
      ? fullName.trim()
      : 'Campus Grievance Officer';

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Please provide a valid institutional email address.' });
    return;
  }

  if (typeof password !== 'string' || password.length < 8) {
    res.status(400).json({ error: 'Admin password must be at least 8 characters long.' });
    return;
  }

  const existingClaimed = db
    .prepare("SELECT id FROM users WHERE role = 'admin' AND password_hash IS NOT NULL")
    .get();
  if (existingClaimed) {
    res.status(409).json({
      error: 'Admin account has already been initialized. Please sign in.',
    });
    return;
  }

  const passwordHash = hashPassword(password);
  const existingAdmin = db
    .prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1")
    .get() as { id: number } | undefined;

  if (existingAdmin) {
    const result = db
      .prepare(
        "UPDATE users SET email = ?, full_name = ?, password_hash = ? WHERE id = ? AND password_hash IS NULL"
      )
      .run(cleanEmail, cleanName, passwordHash, existingAdmin.id);

    if (result.changes === 0) {
      res.status(409).json({ error: 'Admin account already initialized.' });
      return;
    }
  } else {
    db.prepare(
      "INSERT INTO users (usn, full_name, department, email, password_hash, role) VALUES (NULL, ?, 'Administration', ?, ?, 'admin')"
    ).run(cleanName, cleanEmail, passwordHash);
  }

  const adminRow = db
    .prepare(
      "SELECT id, usn, full_name, department, email, password_hash, role FROM users WHERE role = 'admin' LIMIT 1"
    )
    .get() as unknown as DbUserRow;

  const token = signSessionToken(adminRow.id, 'admin');
  res.status(201).json({
    token,
    user: mapUserProfile(adminRow),
  });
}

export function registerStudent(req: Request, res: Response): void {
  const { usn, fullName, department, email, password } = req.body as {
    usn?: string;
    fullName?: string;
    department?: string;
    email?: string;
    password?: string;
  };

  const cleanUsn = typeof usn === 'string' ? usn.trim().toUpperCase() : '';
  const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
  const cleanDept = typeof department === 'string' ? department.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!cleanUsn || !/^[A-Z0-9]{6,15}$/.test(cleanUsn)) {
    res.status(400).json({
      error: 'Enter a valid alphanumeric USN (e.g., 1VT22CS045, 6–15 characters).',
    });
    return;
  }

  if (!cleanName || cleanName.length < 2 || cleanName.length > 80) {
    res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
    return;
  }

  if (!DEPARTMENTS.includes(cleanDept)) {
    res.status(400).json({ error: 'Please select a valid academic department.' });
    return;
  }

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }

  if (typeof password !== 'string' || password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    return;
  }

  const existingEmail = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(cleanEmail);
  if (existingEmail) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const existingUsn = db.prepare('SELECT id FROM users WHERE usn = ?').get(cleanUsn);
  if (existingUsn) {
    res.status(409).json({ error: 'This USN is already registered.' });
    return;
  }

  const passwordHash = hashPassword(password);
  const insertResult = db
    .prepare(
      "INSERT INTO users (usn, full_name, department, email, password_hash, role) VALUES (?, ?, ?, ?, ?, 'student')"
    )
    .run(cleanUsn, cleanName, cleanDept, cleanEmail, passwordHash);

  const createdRow = db
    .prepare(
      'SELECT id, usn, full_name, department, email, password_hash, role FROM users WHERE id = ?'
    )
    .get(insertResult.lastInsertRowid) as unknown as DbUserRow;

  const token = signSessionToken(createdRow.id, 'student');
  res.status(201).json({
    token,
    user: mapUserProfile(createdRow),
  });
}

export function login(req: Request, res: Response): void {
  const { identifier, password, role } = req.body as {
    identifier?: string;
    password?: string;
    role?: UserRole;
  };

  if (role !== 'student' && role !== 'admin') {
    res.status(400).json({ error: 'Invalid login role specified.' });
    return;
  }

  const cleanIdentifier = typeof identifier === 'string' ? identifier.trim() : '';
  if (!cleanIdentifier || typeof password !== 'string' || !password) {
    res.status(400).json({ error: 'Please enter both credentials.' });
    return;
  }

  if (role === 'admin') {
    const adminRow = db
      .prepare(
        "SELECT id, usn, full_name, department, email, password_hash, role FROM users WHERE role = 'admin' AND lower(email) = lower(?) LIMIT 1"
      )
      .get(cleanIdentifier) as DbUserRow | undefined;

    if (!adminRow) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const envAdminPassword = process.env.ADMIN_PASSWORD?.trim() || '';
    let isValid = false;

    if (envAdminPassword) {
      isValid = verifyEnvSecret(password, envAdminPassword);
    } else if (adminRow.password_hash) {
      isValid = verifyPassword(password, adminRow.password_hash);
    } else {
      res.status(403).json({
        error: 'Admin password has not been claimed yet. Complete first-run setup.',
      });
      return;
    }

    if (!isValid) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const token = signSessionToken(adminRow.id, 'admin');
    res.json({ token, user: mapUserProfile(adminRow) });
    return;
  }

  // Student sign-in supports either Email or USN
  const studentRow = db
    .prepare(
      "SELECT id, usn, full_name, department, email, password_hash, role FROM users WHERE role = 'student' AND (lower(email) = lower(?) OR upper(usn) = upper(?)) LIMIT 1"
    )
    .get(cleanIdentifier, cleanIdentifier) as DbUserRow | undefined;

  if (!studentRow || !studentRow.password_hash) {
    res.status(401).json({ error: 'Invalid student email/USN or password.' });
    return;
  }

  if (!verifyPassword(password, studentRow.password_hash)) {
    res.status(401).json({ error: 'Invalid student email/USN or password.' });
    return;
  }

  const token = signSessionToken(studentRow.id, 'student');
  res.json({ token, user: mapUserProfile(studentRow) });
}

export function getMe(req: AuthenticatedRequest, res: Response): void {
  res.json({ user: req.user });
}

export function requestPasswordReset(req: Request, res: Response): void {
  const clientKey = req.ip || 'unknown';
  if (!checkResetRateLimit(`forgot:${clientKey}`)) {
    res.status(429).json({
      error: 'Too many password reset attempts. Please wait 15 minutes and try again.',
    });
    return;
  }

  const { usn, department, email } = req.body as {
    usn?: string;
    department?: string;
    email?: string;
  };

  const cleanUsn = typeof usn === 'string' ? usn.trim().toUpperCase() : '';
  const cleanDept = typeof department === 'string' ? department.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!cleanUsn || !/^[A-Z0-9]{6,15}$/.test(cleanUsn)) {
    res.status(400).json({ error: 'Please enter a valid registered USN.' });
    return;
  }

  if (!DEPARTMENTS.includes(cleanDept)) {
    res.status(400).json({ error: 'Please select your registered academic department.' });
    return;
  }

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const studentRow = db
    .prepare(
      "SELECT id, password_hash FROM users WHERE role = 'student' AND upper(usn) = ? AND lower(email) = ? AND department = ? LIMIT 1"
    )
    .get(cleanUsn, cleanEmail, cleanDept) as { id: number; password_hash: string | null } | undefined;

  if (!studentRow || !studentRow.password_hash) {
    res.status(400).json({
      error: 'No active student account matched those details. Check your USN, department, and email.',
    });
    return;
  }

  const rawToken = generateResetToken();
  const tokenHash = hashResetToken(rawToken);

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      "UPDATE password_resets SET used_at = datetime('now') WHERE user_id = ? AND used_at IS NULL"
    ).run(studentRow.id);

    db.prepare(
      "INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, datetime('now', '+15 minutes'))"
    ).run(studentRow.id, tokenHash);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({
    resetToken: rawToken,
    expiresInMinutes: 15,
  });
}

export function confirmPasswordReset(req: Request, res: Response): void {
  const clientKey = req.ip || 'unknown';
  if (!checkResetRateLimit(`confirm:${clientKey}`)) {
    res.status(429).json({
      error: 'Too many reset confirmation attempts. Please wait 15 minutes and try again.',
    });
    return;
  }

  const { resetToken, newPassword } = req.body as {
    resetToken?: string;
    newPassword?: string;
  };

  const cleanToken = typeof resetToken === 'string' ? resetToken.trim() : '';
  if (!cleanToken || !/^[a-f0-9]{48}$/.test(cleanToken)) {
    res.status(400).json({
      error: 'Your reset session is invalid or expired. Please verify your details again.',
    });
    return;
  }

  if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 128) {
    res.status(400).json({
      error: 'New password must be between 6 and 128 characters long.',
    });
    return;
  }

  const tokenHash = hashResetToken(cleanToken);
  const newPasswordHash = hashPassword(newPassword);

  db.exec('BEGIN IMMEDIATE');
  try {
    const resetRow = db
      .prepare(
        "SELECT id, user_id FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now') LIMIT 1"
      )
      .get(tokenHash) as { id: number; user_id: number } | undefined;

    if (!resetRow) {
      db.exec('ROLLBACK');
      res.status(400).json({
        error: 'This reset session has expired or already been used. Please verify your details again.',
      });
      return;
    }

    const markResult = db
      .prepare(
        "UPDATE password_resets SET used_at = datetime('now') WHERE id = ? AND used_at IS NULL"
      )
      .run(resetRow.id);

    if (markResult.changes !== 1) {
      db.exec('ROLLBACK');
      res.status(400).json({
        error: 'This reset session has already been used.',
      });
      return;
    }

    db.prepare(
      "UPDATE users SET password_hash = ? WHERE id = ? AND role = 'student'"
    ).run(newPasswordHash, resetRow.user_id);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({
    message: 'Password updated successfully. You can now sign in with your new password.',
  });
}
