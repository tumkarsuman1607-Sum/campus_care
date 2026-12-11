-- Campus Complaint Portal (VTU BCS586 Mini Project)
-- Database Schema & Seed Data (SQLite / ANSI-SQL compatible)

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usn TEXT UNIQUE,
  full_name TEXT NOT NULL,
  department TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  role TEXT NOT NULL CHECK (role IN ('student', 'admin')) DEFAULT 'student',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS complaints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_code TEXT NOT NULL UNIQUE,
  student_id INTEGER NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('Academics', 'Hostel', 'Lab/Wi-Fi', 'Infrastructure', 'Ragging/Safety', 'Other')
  ),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('Low', 'Medium', 'High')) DEFAULT 'Medium',
  status TEXT NOT NULL CHECK (status IN ('Pending', 'In Progress', 'Resolved')) DEFAULT 'Pending',
  admin_remarks TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_complaints_student_id ON complaints(student_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category);

CREATE TABLE IF NOT EXISTS password_resets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_password_resets_user_id ON password_resets(user_id);

-- Default Admin Account (password is set via ADMIN_PASSWORD env var or first-run setup)
INSERT OR IGNORE INTO users (id, usn, full_name, department, email, password_hash, role)
VALUES (1, NULL, 'Campus Grievance Officer', 'Administration', 'admin@campus.edu', NULL, 'admin');

-- Sample Student Profiles for Initial Seeded Grievances
INSERT OR IGNORE INTO users (id, usn, full_name, department, email, password_hash, role)
VALUES
  (2, '1VT22CS014', 'Ananya Rao', 'CSE', 'ananya.rao@campus.edu', NULL, 'student'),
  (3, '1VT22IS029', 'Karthik Hegde', 'ISE', 'karthik.hegde@campus.edu', NULL, 'student'),
  (4, '1VT22EC042', 'Meghana Kulkarni', 'ECE', 'meghana.k@campus.edu', NULL, 'student');

-- Sample Seed Complaints across Categories, Priorities, and Resolution Stages
INSERT OR IGNORE INTO complaints (id, ticket_code, student_id, category, title, description, priority, status, admin_remarks, created_at, updated_at)
VALUES
  (
    1,
    'CMP-2026-001',
    2,
    'Lab/Wi-Fi',
    'Frequent Wi-Fi dropouts in 3rd Floor CSE Lab',
    'The access point near Systems Lab 2 disconnects every 15 minutes during afternoon BCS502 lab batches, interrupting cloud compilation exercises.',
    'High',
    'In Progress',
    'Network team inspected AP-304 and scheduled firmware upgrade and channel reassignment for Friday 4:00 PM.',
    datetime('now', '-5 days'),
    datetime('now', '-2 days')
  ),
  (
    2,
    'CMP-2026-002',
    3,
    'Hostel',
    'Solar water heater malfunction in Boys Hostel Block B',
    'Hot water supply on the second floor of Block B has been unavailable since Monday morning due to a leaking return valve.',
    'High',
    'Pending',
    '',
    datetime('now', '-3 days'),
    datetime('now', '-3 days')
  ),
  (
    3,
    'CMP-2026-003',
    4,
    'Academics',
    'Internal assessment timetable clash for 5th Sem Open Elective',
    'The IA-2 slot for Open Elective overlaps with the ECE Signals lab batch B2 schedule on November 18.',
    'Medium',
    'Resolved',
    'Academic Coordinator revised the lab batch B2 slot to November 20 afternoon. Updated circular posted on the department notice board.',
    datetime('now', '-9 days'),
    datetime('now', '-1 days')
  ),
  (
    4,
    'CMP-2026-004',
    2,
    'Infrastructure',
    'Projector flicker in Lecture Hall LH-204',
    'The ceiling-mounted HDMI projector in LH-204 shows a green tint and flickers intermittently during morning lectures.',
    'Medium',
    'Pending',
    '',
    datetime('now', '-1 days'),
    datetime('now', '-1 days')
  ),
  (
    5,
    'CMP-2026-005',
    3,
    'Ragging/Safety',
    'Inadequate street lighting along North Gate walkway',
    'Two LED lamp posts near the library-to-hostel walkway are non-functional after 7:00 PM, reducing visibility for evening study commuters.',
    'High',
    'Resolved',
    'Campus electrical maintenance replaced both fixtures and restored dusk-to-dawn lighting on Tuesday evening.',
    datetime('now', '-12 days'),
    datetime('now', '-4 days')
  ),
  (
    6,
    'CMP-2026-006',
    4,
    'Other',
    'Request for extended reading room hours during VTU exams',
    'Students preparing for 5th semester exams request keeping the central reference hall open until 10:30 PM on weekdays.',
    'Low',
    'In Progress',
    'Proposal forwarded to Chief Librarian and Dean of Student Affairs for security roster approval.',
    datetime('now', '-4 days'),
    datetime('now', '-2 days')
  );
