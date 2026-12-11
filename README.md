# 🏛️ CampusCare — Campus Complaint & Grievance Redressal Portal

**Report. Track. Resolve.**

CampusCare is a full-stack web application designed for colleges and universities to streamline student grievance reporting, departmental tracking, and administrative resolution. Built with React, TypeScript, Express, and SQLite (`node:sqlite`), it provides dedicated role-based portals for students and Grievance Officers.

---

## ✨ Features

### Student Portal
- **USN & Department Registration:** Register using a University Seat Number (USN), academic department (`CSE`, `ISE`, `ECE`, `EEE`, `ME`, `CV`, `AI & ML`, `Data Science`), and institutional email.
- **Flexible Sign-In & Password Recovery:** Sign in via USN or email, with a 2-step **Forgot Password** verification and time-limited reset flow.
- **Submit Grievances:** Categorize complaints (`Academics`, `Hostel`, `Lab/Wi-Fi`, `Infrastructure`, `Ragging/Safety`, `Other`) and assign priority levels (`Low`, `Medium`, `High`).
- **Live Status & Resolution Timeline:** Track ticket counts (`Total`, `Pending Review`, `In Progress`, `Resolved`), filter by status, and view a 3-stage resolution timeline alongside official admin remarks.

### Administrator Console
- **First-Run Admin Setup:** Claim primary Grievance Officer access directly from the UI on initial launch (or configure via `ADMIN_PASSWORD` in `.env`).
- **Multi-Facet Queue Filtering:** Search complaints by ticket ID, student name, USN, or subject, and filter by category, priority, and status.
- **Resolution Workflow:** Update ticket statuses (`Pending` → `In Progress` → `Resolved`) and record official administrative remarks visible to students.

### Security Highlights
- Password hashing using Node's `crypto.scryptSync` with per-user random salts and timing-safe checks.
- Signed HMAC-SHA256 Bearer session tokens held in React memory (never persisted to `localStorage` or `sessionStorage`).
- Parameterized SQLite prepared statements across all database reads and writes.
- Rate-limited password recovery with single-use, 15-minute expiring SHA-256 hashed reset tokens.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind CSS v4, Motion (`motion/react`), Lucide React |
| **Backend** | Node.js (v22.5+), Express 4 |
| **Database** | SQLite via Node.js built-in `node:sqlite` (`DatabaseSync`) |
| **Auth & Crypto** | Node.js `node:crypto` (`scrypt`, HMAC-SHA256, SHA-256) |
| **Build & Dev Tools** | Vite 8, `tsx`, `esbuild`, `dotenv` |

---

## 📁 Project Structure

```text
├── database/
│   └── schema.sql            # SQLite schema (users, complaints, password_resets) & seed records
├── public/                   # Static public assets
├── src/
│   ├── assets/images/        # Campus banner image assets
│   ├── components/           # Navbar & Status/Priority indicators
│   ├── lib/api.ts            # Typed frontend API client
│   ├── pages/                # AuthPage, StudentDashboard, SubmitComplaintPage, AdminDashboard
│   ├── server/
│   │   ├── controllers/      # Auth & complaint business logic
│   │   ├── middleware/       # Bearer auth & role-verification guards
│   │   ├── routes/           # Express API routers
│   │   ├── utils/crypto.ts   # Password hashing, reset tokens, and session signing
│   │   └── db.ts             # SQLite initialization and WAL setup
│   ├── types/portal.ts       # Shared TypeScript interfaces & enums
│   ├── App.tsx               # Root layout, routing state & footer
│   └── index.css             # Global styles & Tailwind CSS v4 entry
├── server.ts                 # Express + Vite server entry point (Port 3000)
├── .env.example              # Environment variable template
├── index.html                # HTML entry & Google Fonts
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 🚀 Getting Started Locally

### Prerequisites
- **Node.js v22 LTS (`v22.5.0` or newer)** — required for the built-in `node:sqlite` module.

### 1. Clone the Repository
```bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables (Optional)
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
*(On Windows PowerShell: `Copy-Item .env.example .env`)*

Default values work automatically out of the box—the SQLite database is created and seeded at `./database/campus_complaints.db` when the server starts.

### 4. Run in Development Mode
```bash
npm run dev
```
Open your browser and visit:
```text
http://localhost:3000
```

### 5. Build & Run for Production
```bash
npm run build
NODE_ENV=production npm start
```

---

## ⚙️ Environment Variables

| Variable | Description | Default |
| :--- | :--- | :--- |
| `DB_PATH` | Path to the local SQLite database file | `./database/campus_complaints.db` |
| `ADMIN_EMAIL` | Default Grievance Officer email | `admin@campus.edu` |
| `ADMIN_PASSWORD` | Optional admin password override (leave empty to claim via first-run UI) | *(empty)* |
| `SESSION_SECRET` | Optional HMAC signing secret for session tokens | *(ephemeral random key)* |

---

## 🔌 API Endpoints

### Authentication (`/api/auth`)
- `GET /api/auth/admin-status` — Check whether the admin account requires first-run setup
- `POST /api/auth/admin-setup` — Claim initial administrator credentials
- `POST /api/auth/register` — Register a new student account
- `POST /api/auth/login` — Sign in as Student or Admin
- `POST /api/auth/forgot-password` — Verify student identity (`usn`, `department`, `email`) and issue a 15-minute reset token
- `POST /api/auth/reset-password` — Reset student password using the single-use reset token
- `GET /api/auth/me` — Fetch the authenticated user's profile

### Complaints (`/api/complaints`)
- `GET /api/complaints/my` — List complaints and summary metrics for the signed-in student
- `POST /api/complaints` — Submit a new grievance (`student` role required)
- `GET /api/complaints/admin` — Search/filter all campus complaints (`admin` role required)
- `PATCH /api/complaints/:id` — Update complaint status and official remarks (`admin` role required)

---

## 📄 Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express + Vite development server on port `3000` |
| `npm run build` | Compiles the frontend production bundle into `dist/` |
| `npm start` | Starts the server with Node.js (`node server.ts`) |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
