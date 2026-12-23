# KSEB FaultTrack — Real-Time Electricity Complaint Registration & Technician Tracking System

A thin, runnable full-stack vertical slice for a final-year engineering project built with **React (Vite)**, **Node.js (Express REST API)**, and **MySQL 8**, featuring JWT + bcrypt authentication, strict role-based authorization (RBAC), photo uploads, Google Maps integration (with an interactive local pin-map fallback), and pluggable FCM/SMS notification stubs.

---

## Project Structure

```text
Project/
├── README.md
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── schema.sql              # MySQL 8 database & table definitions
│   ├── seed.sql                # Seed users (all 4 roles), complaints, history & notifications
│   ├── scripts/
│   │   └── hashPassword.js     # CLI helper to generate bcrypt hashes
│   ├── uploads/                # Local image upload storage (auto-validated JPG/PNG/WebP <= 5 MB)
│   └── src/
│       ├── config/env.js
│       ├── db/pool.js
│       ├── middleware/         # auth.js (JWT + RBAC), upload.js (multer), errorHandler.js
│       ├── services/           # codeGenerator.js, notificationService.js (in_app + FCM/SMS stubs)
│       ├── controllers/
│       ├── routes/
│       ├── utils/validators.js
│       ├── app.js
│       └── server.js
└── client/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js          # Proxies /api and /uploads to http://localhost:5000
    └── src/
        ├── api/client.js
        ├── context/AuthContext.jsx
        ├── utils/format.js
        ├── components/         # Layout, ProtectedRoute, StatusBadge, ComplaintMap, ComplaintTimeline, NotificationDrawer
        └── pages/              # LoginPage, RegisterPage, ConsumerDashboard, SectionOfficeDashboard, TechnicianDashboard, AdminReportsPage
```

---

## Prerequisites

- **Node.js 18+** (`node -v`)
- **MySQL 8.0+** (local MySQL Server, XAMPP/WAMP MySQL 8, or Docker MySQL 8)
- *(Optional)* A **Google Maps JavaScript API** key (`VITE_GOOGLE_MAPS_API_KEY`)

---

## 1. MySQL 8 Database Setup & Seed

Run the schema and seed scripts in order using the MySQL CLI (or MySQL Workbench):

```powershell
# From the repository root:
mysql -u root -p < server/schema.sql
mysql -u root -p < server/seed.sql
```

*(In MySQL Workbench: open and execute `server/schema.sql` first, then `server/seed.sql`.)*

Verify the imported tables:

```sql
USE kseb_complaints;
SHOW TABLES;
SELECT id, username, name, role FROM users;
SELECT id, code, area, fault_type, status FROM complaints;
```

### Seeded Login Credentials

All seeded demo accounts use the password **`Password@123`**:

| Role | Username / Consumer No. | Name | Phone |
| --- | --- | --- | --- |
| **Consumer** | `115566778899` | Meera Krishnan | `+91 98470 11223` |
| **Consumer** | `115566779900` | Rajesh Menon | `+91 98470 22334` |
| **Section Office** | `so_edappally` | Suresh Babu | `+91 94471 10001` |
| **Technician** | `tech_arun` | Arun Kumar | `+91 94471 20001` |
| **Technician** | `tech_deepak` | Deepak Nair | `+91 94471 20002` |
| **Admin** | `admin_kseb` | Lakshmi Devi | `+91 94471 30001` |

To generate a fresh bcrypt hash for any custom password:

```powershell
cd server
npm run hash-password -- "YourNewPassword"
```

---

## 2. Backend Setup (`/server`)

```powershell
cd server
Copy-Item .env.example .env
# Edit .env with your MySQL credentials (DB_USER, DB_PASSWORD, DB_NAME) and a secure JWT_SECRET
npm install
npm run dev
```

*(On Windows PowerShell, if `npm.ps1` is blocked by execution policy, use `npm.cmd install` and `npm.cmd run dev`.)*

The API listens on `http://localhost:5000`.
Health check: `GET http://localhost:5000/api/health`

### External Notification Stubs

Every complaint event writes rows to MySQL `notifications` and invokes modular stubs inside `server/src/services/notificationService.js`:
- `in_app`: persisted directly in MySQL and displayed in the top-bar notification drawer and complaint tracker.
- `fcm`: persisted with channel `fcm` and logged to the server console (`[FCM STUB] ...`). Replace `sendFcmStub` with `firebase-admin` when deploying.
- `sms`: persisted with channel `sms` and logged to the server console (`[SMS STUB] ...`). Replace `sendSmsStub` with your SMS gateway (CDAC/MSG91/Twilio) when deploying.

---

## 3. Frontend Setup (`/client`)

Open a second terminal:

```powershell
cd client
Copy-Item .env.example .env
# Optional: set VITE_GOOGLE_MAPS_API_KEY in .env for live Google Maps tiles.
# If omitted, Section Office automatically uses the built-in interactive pin map fallback.
npm install
npm run dev
```

Open **`http://localhost:5173`** in Chrome, Edge, or a mobile browser on your network.

---

## 4. API Endpoints & RBAC Matrix

| Method | Route | Allowed Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API + MySQL connectivity check |
| `POST` | `/api/auth/register` | Public | Consumer self-registration |
| `POST` | `/api/auth/login` | Public | Unified login for all 4 roles |
| `GET` | `/api/auth/me` | Authenticated | Current user profile |
| `POST` | `/api/complaints` | `consumer` | Register fault (supports multipart `photo` <= 5 MB) |
| `GET` | `/api/complaints` | All authenticated (scoped) | Consumer: own; Technician: assigned; Section Office/Admin: all |
| `GET` | `/api/complaints/:id` | All authenticated (scoped) | Detail + `status_history` + user's notifications |
| `PATCH` | `/api/complaints/:id/assign` | `section_office` | Assign technician & set/update ETA |
| `POST` | `/api/complaints/:id/accept` | `technician` (assigned) | Accept assigned job |
| `PATCH` | `/api/complaints/:id/status` | `technician` (assigned) | Update to `on_the_way`, `work_in_progress`, or `resolved` (sets `resolved_at`, remark required) |
| `GET` | `/api/technicians` | `section_office`, `admin` | Technician list with active/resolved counts |
| `GET` | `/api/notifications` | Authenticated | Logged-in user's notifications |
| `GET` | `/api/reports/summary` | `admin` | KPIs, area-wise faults, category breakdown, technician performance |

---

## 5. Smoke-Test with `curl` (or Postman)

Use `curl.exe` on Windows PowerShell (to avoid PowerShell's `curl` alias).

### a) Health Check
```powershell
curl.exe -s http://localhost:5000/api/health
```

### b) Login as Consumer & Save Token
```powershell
curl.exe -s -X POST http://localhost:5000/api/auth/login `
  -H "Content-Type: application/json" `
  -d "{\"username\":\"115566778899\",\"password\":\"Password@123\"}"
```

Copy the returned `token` into `$TOKEN`:

```powershell
$TOKEN = "<paste-jwt-here>"
```

### c) Register a Complaint (multipart with optional photo)
```powershell
curl.exe -s -X POST http://localhost:5000/api/complaints `
  -H "Authorization: Bearer $TOKEN" `
  -F "fault_type=no_power" `
  -F "area=Edappally" `
  -F "description=Power outage near Toll Junction pole #E-14" `
  -F "lat=10.0261" `
  -F "lng=76.3125"
# Optional photo:
# -F "photo=@C:\path\to\fault.jpg"
```

### d) Verify RBAC Rejection (Consumer calling Admin report -> expects `403`)
```powershell
curl.exe -i -s http://localhost:5000/api/reports/summary `
  -H "Authorization: Bearer $TOKEN"
```

### e) Login as Section Office & Assign Technician
```powershell
curl.exe -s -X POST http://localhost:5000/api/auth/login `
  -H "Content-Type: application/json" `
  -d "{\"username\":\"so_edappally\",\"password\":\"Password@123\"}"

$SO_TOKEN = "<paste-so-jwt>"
curl.exe -s -X PATCH http://localhost:5000/api/complaints/1/assign `
  -H "Authorization: Bearer $SO_TOKEN" `
  -H "Content-Type: application/json" `
  -d "{\"technician_id\":4,\"eta\":\"2026-12-23T18:30:00Z\",\"remark\":\"Crew dispatched\"}"
```

### f) Login as Technician, Accept & Resolve Job
```powershell
curl.exe -s -X POST http://localhost:5000/api/auth/login `
  -H "Content-Type: application/json" `
  -d "{\"username\":\"tech_arun\",\"password\":\"Password@123\"}"

$TECH_TOKEN = "<paste-tech-jwt>"
curl.exe -s -X POST http://localhost:5000/api/complaints/2/accept `
  -H "Authorization: Bearer $TECH_TOKEN"

curl.exe -s -X PATCH http://localhost:5000/api/complaints/2/status `
  -H "Authorization: Bearer $TECH_TOKEN" `
  -H "Content-Type: application/json" `
  -d "{\"status\":\"on_the_way\",\"remark\":\"Leaving section office\"}"

curl.exe -s -X PATCH http://localhost:5000/api/complaints/2/status `
  -H "Authorization: Bearer $TECH_TOKEN" `
  -H "Content-Type: application/json" `
  -d "{\"status\":\"resolved\",\"remark\":\"Replaced blown HRC fuse and restored supply\"}"
```

### g) Admin Summary Report
```powershell
curl.exe -s -X POST http://localhost:5000/api/auth/login `
  -H "Content-Type: application/json" `
  -d "{\"username\":\"admin_kseb\",\"password\":\"Password@123\"}"

$ADMIN_TOKEN = "<paste-admin-jwt>"
curl.exe -s http://localhost:5000/api/reports/summary `
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

## Security Notes

- Passwords are hashed using **bcrypt** (10 rounds).
- Every protected route requires a valid **JWT** (`Authorization: Bearer <token>`) and checks role membership server-side via `authorize(...)`.
- Consumers can only view their own complaints; technicians can only view/accept/update complaints assigned to them.
- Uploaded photos are restricted to `image/jpeg`, `image/png`, and `image/webp` up to **5 MB** and stored under randomized filenames in `server/uploads/`.
- All SQL queries use parameterized placeholders (`?`) via `mysql2/promise`.
- Never commit `server/.env` or `client/.env` to source control.
