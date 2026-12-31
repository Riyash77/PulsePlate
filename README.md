# 🚌 PULSE PLATE — Smart Vehicle Identification System
## KPRIET College, Coimbatore

---

## Quick Start (One-Click)

Simply double-click **`START-SBAMS.bat`** in the root directory!
It will automatically launch:
- 🚀 **Backend API** (port 5000)
- 🖥️ **Admin Portal** (port 3001)
- 📱 **Student Portal** (port 3002)
- 🌐 **ngrok Cloud Tunnel** (if configured)
- 🌐 Automatically opens the portals in your default browser.

To stop all services cleanly, double-click **`STOP-SBAMS.bat`**.

---

## Manual Start

### 1. Prerequisites
- Node.js v18+
- PostgreSQL 14+ (running on localhost:5432)
- Python 3.8+ (for AI simulator)

### 2. Setup Database
```powershell
cd backend
npm run setup-db
```

### 3. Start Backend
```powershell
cd backend
npm run dev
# Runs on http://localhost:5000
```

### 4. Start Admin Portal (UI 1)
```powershell
cd admin-portal
npm run dev
# Runs on http://localhost:3001
```

### 5. Start Student Portal (UI 2)
```powershell
cd student-portal
npm run dev
# Runs on http://localhost:3002
```

### Student roster login

For local sign-in, select the two adjacent cells in one workbook row: **G:H**
for students (Gmail account and Password) or **D:E** for drivers (Account and
Password). Copy once, paste into the first field on the matching portal and
choose **Sign In**. The password is case-sensitive. Clear the clipboard afterward.

The student portal uses `POST /api/auth/student-login`, not the staff login.
Set `VITE_MOCK_MODE=false` and `VITE_API_URL=http://localhost:5000` for local use.
Keep workbooks private; never publish them in Git, static assets, or a frontend bundle.

1. Stop the local backend before opening its embedded database. Use Node and Python with `openpyxl` installed.
2. Place `Students database.xlsx` in the repository root. Its active sheet needs
   `Name`, `Year`, `Roll.no`, `Address location`, `Bus no`, `Gmail account`, `Password`, `Dep`.
3. From `backend`, run `npm run import-students -- local`. Wait for the imported count before starting the backend.
4. Start both services normally. Open `http://localhost:3002` on this machine.
   Enter the workbook college email or roll number and exact password (case-sensitive roll number for the local test roster).
   Do not expose this test environment through tunnels or use these passwords on real accounts.

The import hashes passwords, archives the five demo logins and maps each bus number to the fleet.
An address is only used as a boarding stop if it matches a stop on that route.
Otherwise select the actual stop in Profile. Reimporting replaces the listed students'
passwords and bus preferences; it does not remove omitted students. Back up the database first.
Excel edits are not synced automatically.

#### Render: setup without a separate PostgreSQL service

1. From `backend` on Windows, run `npm run prepare-render` with both workbooks
   present. The command generates **new**, unique hosted passwords without changing
   either local workbook. It writes two files under `%LOCALAPPDATA%\PulsePlate\Render`.
   Keep `Render Logins.xlsx` private. Give each person only their own login.
2. Deploy the backend code first. In Render select **pulseplate-backend → Environment →
   Secret Files → Add file**. Name it `render-accounts.json` and paste the complete
   contents of the generated JSON file. Save and deploy. Do not upload the Excel
   workbook, put the JSON in Git, or add it to either static portal. It contains
   personal roster data and password hashes. Only use authorized data.
3. The first database request loads the accounts. Check the backend logs for
   `Render accounts ready` and sign in using **Account** and **Password** from
   the new workbook. The secret file controls the two primary staff logins instead
   of the environment password overrides. Loading the file disables the two
   additional seeded admin logins.
4. Keep the secret file configured. It rebuilds accounts on a fresh embedded database;
   it is **not** a backup of attendance, requests or edited preferences. Use managed
   PostgreSQL for durable operational data. Replacing the file rotates passwords and
   resets included students' bus preferences. Moving the old output files to secure
   storage is required before regenerating them.

#### Render: private student import from an authorized workstation with PostgreSQL

1. Use an approved roster, not the generated test records. Verify identities, email ownership
   and bus assignments. In a private workbook copy, replace **every** password with a unique
   password-manager-generated value (at least 16 characters, at most 72 UTF-8 bytes).
   Deliver passwords privately through an approved channel, never via a shared workbook.
2. Deploy the backend with the repository root available (it reads `database` alongside `backend`),
   managed PostgreSQL `DATABASE_URL`, `NODE_ENV=production` and a private `JWT_SECRET`.
   Set student `VITE_MOCK_MODE=false` and `VITE_API_URL` to the backend HTTPS origin, then rebuild.
   Make a student sign-in request to initialize the schema before importing. Verify the database
   is reachable. Disable or rotate **all** seeded staff and driver credentials before public use,
   including any that overlap student addresses. Do not run the demo setup against live data.
3. On the workstation, allow only its IP for external database access. Supply Render's **external**
   PostgreSQL URL without query parameters as `DATABASE_URL` in the process environment using a
   secret manager. From `backend` run `npm run import-students -- render "C:\Private\Roster.xlsx"`.
   The command connects directly with certificate verification and has no embedded fallback.
4. Check the imported count and test two distinct student profiles. Clear the temporary environment
   variable, revoke workstation access, and securely dispose of plaintext password copies.

### 6. Run AI Demo Simulator
```powershell
cd ai-module
python demo_simulator.py
```

---

## Staff and driver setup

Normal portal builds always use the backend. Mock responses require both Vite test mode
and `VITE_MOCK_MODE=true`. No sign-in shortcuts are shown.

To initialize or rotate the primary admin and AO passwords, set `STAFF_ADMIN_PASSWORD`
and `STAFF_AO_PASSWORD` as backend-only environment secrets. Restart the API and make
a database request. Remove the overrides after the credentials have been saved.
Never put passwords in frontend variables. Use distinct, strong passwords in production.

With the local backend stopped, run `npm run import-drivers` from `backend` to import
`Driver's database.xlsx`. This hashes the Password column, matches main drivers by
Assigned bus and creates unassigned substitute accounts. Restart the backend and use
the staff portal on `http://localhost:3001` with Account or Driver ID and the exact
Password from the same row. These test accounts are localhost-only. Reimport after
editing the workbook. A changed bus assignment for an existing ID requires review.

### Seed accounts for isolated testing

| Role    | Email                       | Password   |
|---------|-----------------------------|------------|
| Admin 2 | 23ec115@kpriet.ac.in        | 23EC115    |
| Admin 3 | 23ecl03@kpriet.ac.in        | 23ECL03    |
| Driver  | driver1@kpriet.ac.in        | Driver1    |
| Student (mock mode only) | student1@kpriet.ac.in       | Student1   |

---

## Mobile Apps

Android apps for students and drivers are in `downloads/`. See [MOBILE-APPS.md](MOBILE-APPS.md) to install or build them.

## System Architecture

```
Edge Device (Camera) ──► Backend API (Node.js) ──► PostgreSQL
                                │
                    ┌───────────┴────────────┐
                    │                        │
              Admin Portal            Student Portal
           (localhost:3001)         (localhost:3002)
              AO / Admin                Students
               / Driver
```

## Features

### Demo Fleet and Locations
- 30 seeded buses: 12 on Coimbatore routes, 6 on Tiruppur, 6 on Erode–Perundurai, and 6 on Mettupalayam routes.
- The added routes and travel times are sample demo data; verify them against actual operating routes before deployment.
- The fleet expansion is applied during database setup and when the backend starts, including for an existing seeded database.

### UI 1 – Admin Portal
- 🔐 Role-based login (AO, Admin, Driver)
- 📊 Live dashboard with bus/driver statistics
- ⏰ Bus timing panel (🟢 On Time / 🔴 Late) — window: 08:00–08:45
- 🏆 Daily bus ranking by punctuality score
- 🚌 Bus details with route & stops
- 👤 Driver details with presence status
- 📋 Gate pass request/approval workflow (AO only)
- 🗺️ Route change request/approval (AO only)
- 📝 Attendance logs with ANPR confidence scores
- 🔍 AI safety logs (face match, drowsiness, seatbelt)
- ⚡ Real-time updates via WebSocket

### UI 2 – Student Portal (PWA)
- 📱 Mobile-first design with bottom navigation
- 🚌 My bus status (Green = inside, Red = left campus)
- ⏱️ ETA prediction for each stop when bus exits
- 🗺️ Complete route with all stops
- 🔔 Real-time notifications on bus events
- 📋 Notification history
- ⚙️ Bus & stop selection in profile

### AI Module (Demo Simulator)
- 🔢 ANPR (number plate recognition)
- 👤 Face verification (driver identity check)
- 😴 Drowsiness detection
- 🪑 Seatbelt detection
- 4 simulation scenarios (Morning, Evening, Continuous, Single)

---

## Folder Structure
```
SBAMS/
├── backend/           # Node.js + Express API (port 5000)
├── admin-portal/      # React Admin UI (port 3001)
├── student-portal/    # React Student PWA (port 3002)
├── student-app/       # Android project for the student portal
├── driver-app/        # React + Android driver app
├── downloads/         # Installable APKs
├── ai-module/         # Python AI simulator
└── database/          # schema.sql + seed.sql
```

## Tech Stack
- **Backend**: Node.js, Express, Socket.IO, JWT, bcrypt
- **Database**: PostgreSQL
- **Admin UI**: React (Vite), React Router, Axios
- **Student UI**: React (Vite, PWA), Socket.IO client
- **AI Simulator**: Python, requests
- **Styling**: Custom CSS (glassmorphic dark theme)
