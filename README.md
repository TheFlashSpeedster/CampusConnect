# CampusConnect — Production-Ready Campus Event Discovery & Clash Management Platform

> **INT335 Design Thinking Project (P17)**  
> *Too Many Posters, Too Little Signal: Campus Event Discovery and Clash Management*

---

## 1. Project Overview

CampusConnect resolves the three critical challenges in campus life:
1. **Information Overload & Poster Blindness**: Students miss relevant campus events because announcements are scattered across chaotic physical noticeboards and noisy WhatsApp groups.
2. **Poor Audience Targeting**: Event organisers struggle to reach interested students and face high (40%+) no-show rates.
3. **Uncoordinated Event Clashes**: Societies frequently double-book venues or schedule competing major events at the same hour due to the lack of a unified campus schedule.

CampusConnect provides a **full-width, mobile-first, minimal and clean platform** with rule-based personalized discovery, automated 3-tier clash detection, concurrency-controlled event waitlists, and paperless administrative clearance.

---

## 2. Technology Stack

- **Frontend**: React 18, Vite, TypeScript, React Router 6, Tailwind CSS, Lucide React icons.
- **Backend**: Node.js, Express.js, TypeScript, REST API architecture.
- **Database**: SQLite with `better-sqlite3`, WAL mode, foreign keys, transaction safety, and schema migrations (`schema_migrations`).
- **Authentication**: Email and password only (Bcrypt hashing, secure HTTP-only cookies, JWT verification, rate limiting, token-based recovery).
- **Validation**: Zod schemas for all client and server requests.
- **Timezone**: Asia/Kolkata (IST, UTC+05:30) with UTC storage.
- **Containerization**: Multi-stage Dockerfiles and Docker Compose with persistent named volume for SQLite and uploads.

---

## 3. Demo Credentials

The platform is pre-seeded with realistic campus demo accounts (`password: password123`):

| Role | Email | Name | Department / Access Level |
| :--- | :--- | :--- | :--- |
| **Student** | `student@campusconnect.internal` | Priya Sharma | 2nd Year CSE · Personalized Feed & Tickets |
| **Club Organiser** | `organiser@campusconnect.internal` | Kabir Mehta | 3rd Year ECE · Event Creation & Check-in |
| **Club Admin** | `clubadmin@campusconnect.internal` | Ananya Deshmukh | 3rd Year Lead · Club Management & Events |
| **Venue Admin** | `venueadmin@campusconnect.internal` | Dr. Sunita Rao | Estate & Venues · Clearances & Blackouts |
| **Super Admin** | `superadmin@campusconnect.internal` | Prof. Ramesh Verma | Dean of Student Affairs · System & Audits |

*Tip: The Sign In page features 1-click demo buttons to switch between any of these accounts.*

---

## 4. Key Functional Features

### A. Student Experience
- **Discovery Feed**: Rule-based personalized recommendations based on interests, followed clubs, and past registrations.
- **Browse Catalog**: Real-time debounced keyword search, category chips, club filter, venue filter, online/offline filter, and sorting.
- **Event Detail & Pass**: Displays countdown, remaining seats, admission ticket code (`TKT-...`), QR simulation, and venue details.
- **Dynamic Auto-Waitlist**: When event capacity is reached, students join a numbered queue. If any confirmed student cancels, the next waitlisted user is **automatically promoted** and issued a valid ticket!
- **Campus Calendar**: Interactive Month view and Agenda view with category color chips, "Today" quick jump, and "My Events Only" filter.
- **Profile & Interests Manager**: Students check/uncheck interest topics (Technical, Workshops, Cultural, Design, Talks, Quizzes) to instantly update recommendation scoring.

### B. Organiser Portal & Live Clash Engine
- **7-Step Event Creation Wizard**:
  1. Basic info (Title, Summary, Description)
  2. Category & topic tags
  3. Schedule & Timings (Start, End, Deadline)
  4. Campus Venue or Online meeting link
  5. Capacity & Admission details
  6. Poster Media
  7. **Live Clash Detection Review**:
     - **Hard Venue Conflict**: Flags if another approved/pending event or venue maintenance blackout occupies the venue during overlapping hours. Blocks approval submission.
     - **Scheduling Conflict**: Flags major campus events (>200 capacity) occurring at the same time.
     - **Audience Conflict**: Flags parallel events targeting the same audience or category.
- **Attendee Management & Fast Check-In**: Table of registered attendees, ticket verification by code, and one-click CSV export.

### C. Venue & Administrative Control
- **Clearance Queue**: Venue administrators review pending events with pre-calculated clash badges.
- **Approval Actions**: 1-click Approve, Reject with mandatory reason, or Request Schedule Modification.
- **Venue Management**: Add new campus venues and schedule maintenance blackout slots.
- **Super Admin Dashboard**: Full-platform overview metrics, searchable user table with live role switching, analytics charts, and audit trail.

### D. INT335 Design Thinking Hub (`/design-thinking`)
- **Phase 1 (Empathize)**: 8+ student research interviews, 3 club organiser interviews, 1 venue admin interview with direct quotes.
- **Phase 2 (Define)**: Research personas (Overwhelmed Priya, Organiser Ananya), Point of View (POV) statement, and 4 How Might We (HMW) questions.
- **Phase 3 (Ideate)**: 30+ concept log, screening matrix, selected concepts vs rejected alternatives.
- **Phase 4 (Prototype & Test)**: Feedback capture matrix (+, Δ, ?, !), usability testing logs, and Before vs After iteration records.
- **Phase 5 (Live Test Logger)**: Researchers can log real-time usability session feedback directly to the database.

---

## 5. Getting Started (Local Development)

### Prerequisites
- Node.js 22 LTS
- npm 10+

### Installation & Setup

```bash
# 1. Clone the repository and install dependencies
npm install

# 2. Run database migrations
npm run db:migrate

# 3. Seed database with demo accounts and campus events
npm run db:seed

# 4. Start backend and frontend in development mode
npm run dev
```

The frontend will run at `http://localhost:5173` and the backend REST API at `http://localhost:5001`.

---

## 6. Running Automated Tests

```bash
# Run all backend and frontend tests across workspaces
npm run test

# Run backend unit & clash engine tests only
npm run test --workspace=backend

# Run frontend React component tests only
npm run test --workspace=frontend
```

---

## 7. Docker & Production VPS Deployment

### Build & Run with Docker Compose
```bash
# Build production images and start services
docker compose up -d --build

# View container logs
docker compose logs -f

# Verify backend healthcheck
curl http://localhost:5001/api/health
```

The application mounts a persistent volume `campusconnect-data` to `/app/data` to ensure SQLite database files (`campusconnect.db`) and uploaded media survive container restarts and deployments.

---

## 8. Database Backup & Restore

### Safe Atomic Backup
```bash
# Performs a non-blocking online backup (safe for WAL mode)
./scripts/backup-db.sh ./backend/data/campusconnect.db ./backend/data/backups
```

### Restore from Backup
```bash
# Restores database from a designated snapshot
./scripts/restore-db.sh ./backend/data/backups/campusconnect_YYYYMMDD_HHMMSS.db ./backend/data/campusconnect.db
```
