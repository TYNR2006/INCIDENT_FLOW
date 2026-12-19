# IncidentFlow — DevOps Incident Management & Tracking Platform

IncidentFlow is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application built for engineering teams to report software incidents, assign ownership, track severity and status, collaborate via investigation comments, and audit resolution history.

---

## 1. Problem Statement

Software engineering and DevOps teams often struggle with fragmented incident reporting across chat threads and spreadsheets, leading to unclear ownership, delayed triage, and missing post-incident audit trails. IncidentFlow centralizes the incident lifecycle—from reporting and severity classification to engineer assignment, investigation notes, activity history, and operational analytics.

---

## 2. Features

- **Authentication & Role-Based Access Control (RBAC)**
  - User registration, login, logout, and persistent sessions using JWT stored in HTTP-only cookies.
  - Password hashing with `bcryptjs`.
  - Two roles enforced on both backend and frontend:
    - `ADMIN`: View all incidents, assign engineers, update/delete any incident, manage user roles, view full analytics and activity history.
    - `ENGINEER`: Create incidents, view team/reported/assigned incidents, update permitted fields and resolve assigned/reported incidents, post comments.
- **Incident Management**
  - Full CRUD lifecycle with auto-generated incident codes (`INC-...`).
  - Severity levels (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`), statuses (`OPEN`, `INVESTIGATING`, `RESOLVED`), and categories (`APPLICATION`, `DATABASE`, `NETWORK`, `SECURITY`, `INFRASTRUCTURE`, `OTHER`).
  - Search by ID/title/description, multi-criteria filtering, sorting, and pagination.
- **Operational Analytics Dashboard**
  - MongoDB aggregation-backed KPIs (Total, Open, Investigating, Resolved, Active Critical, Assigned to Me).
  - Recharts visualizations: Incidents by Severity, Incidents by Status, and 14-Day Incident Trend.
  - Operational queues: Critical Incident Alerts, My Assigned Incidents, Recent Incidents, Recently Resolved.
- **Collaboration & Immutable Activity History**
  - Per-incident investigation comments with empty-comment validation.
  - Automatic, immutable `ActivityLog` entries for creation, updates, severity/status changes, assignments, comments, and resolution.

---

## 3. Technologies Used

- **Frontend:** React 18, Vite, React Router, Axios, Tailwind CSS v4, Lucide React, Recharts
- **Backend:** Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, CORS, `express-rate-limit`, `cookie-parser`
- **Database:** MongoDB (MongoDB Atlas or local MongoDB)
- **Testing:** Vitest, Supertest, `mongodb-memory-server`, React Testing Library, `jsdom`

---

## 4. Architecture Diagram

```text
+-----------------------+         HTTP / JSON (Cookies)        +-------------------------+
|   React + Vite SPA    |  <-------------------------------->  |  Express.js REST API    |
|  (Tailwind, Recharts) |         /api/* (Vite Proxy)          |  (JWT, RBAC, Zod, Rate  |
+-----------------------+                                      |   Limit, Helmet, CORS)  |
                                                               +------------+------------+
                                                                            |
                                                                      Mongoose ODM
                                                                            |
                                                               +------------v------------+
                                                               |        MongoDB          |
                                                               | Users, Incidents,       |
                                                               | Comments, ActivityLogs  |
                                                               +-------------------------+
```

---

## 5. Database Schema Overview

- **User:** `name`, `email` (unique), `password` (hashed, `select: false`), `role` (`ADMIN` | `ENGINEER`), `team`, `isActive`, timestamps.
- **Incident:** `incidentId` (unique), `title`, `description`, `severity`, `status`, `category`, `team`, `reporter` (ref `User`), `assignedTo` (ref `User`), `resolvedAt`, timestamps. Indexed on `{ status, severity, category }`, `{ assignedTo, status }`, `{ createdAt }`, and `{ team }`.
- **Comment:** `incident` (ref `Incident`), `author` (ref `User`), `content`, timestamps.
- **ActivityLog:** `incident` (ref `Incident`), `user` (ref `User`), `action`, `previousValue`, `newValue`, `details`, timestamps.

---

## 6. API Endpoint Documentation

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API health check |
| `POST` | `/api/auth/register` | Public | Register a new `ENGINEER` account |
| `POST` | `/api/auth/login` | Public | Authenticate user and set HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Auth | Get current authenticated user |
| `PATCH` | `/api/auth/me` | Auth | Update current user's name/team |
| `GET` | `/api/users` | Auth | List users (Admins see all; Engineers see active) |
| `PATCH` | `/api/users/:id` | Admin | Update user role, team, or active status |
| `GET` | `/api/incidents` | Auth | List incidents with search, filters, sort, pagination |
| `POST` | `/api/incidents` | Auth | Create a new incident |
| `GET` | `/api/incidents/:id` | Auth | Get incident details (role/team enforced) |
| `PATCH` | `/api/incidents/:id` | Auth | Update incident fields / resolve incident |
| `PATCH` | `/api/incidents/:id/assign` | Admin | Assign or unassign an engineer |
| `DELETE` | `/api/incidents/:id` | Admin | Delete an incident and its comments/logs |
| `GET` | `/api/incidents/:incidentId/comments` | Auth | List comments for an incident |
| `POST` | `/api/incidents/:incidentId/comments` | Auth | Add a comment to an incident |
| `GET` | `/api/activity` | Auth | Recent activity logs |
| `GET` | `/api/activity/incident/:incidentId` | Auth | Activity timeline for a specific incident |
| `GET` | `/api/dashboard/stats` | Auth | Aggregated KPIs, charts, and operational queues |

---

## 7. Project Folder Structure

```text
IncidentFlow/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Reusable UI (Badges, Feedback, ProtectedRoute, Charts, StatCard)
│   │   ├── context/            # AuthContext, ToastContext
│   │   ├── layouts/            # DashboardLayout (Sidebar + Header)
│   │   ├── pages/              # Login, Register, Dashboard, Incidents, CreateIncident, IncidentDetails, Profile, NotFound
│   │   ├── services/           # Axios client & API service modules
│   │   └── test/               # Vitest + React Testing Library specs
│   └── vite.config.js
├── server/                     # Node.js + Express backend
│   ├── src/
│   │   ├── config/             # MongoDB connection
│   │   ├── controllers/        # Route controllers
│   │   ├── middleware/         # Auth, RBAC, Zod validation, error handling
│   │   ├── models/             # Mongoose schemas
│   │   ├── routes/             # Express routers
│   │   ├── seed/               # Development database seeder
│   │   ├── services/           # Business logic & activity logging
│   │   ├── utils/              # ApiError & asyncHandler
│   │   ├── validators/         # Zod request schemas
│   │   ├── app.js              # Express app setup
│   │   └── server.js           # HTTP server entrypoint
│   └── tests/                  # Vitest + Supertest + mongodb-memory-server tests
└── docs/
    └── CODE0_USAGE.md          # Code0 AI usage documentation
```

---

## 8. Prerequisites

- **Node.js** v20.19+ (Node.js 22 recommended)
- **npm** v9+
- **MongoDB** (MongoDB Atlas URI or local MongoDB server)

---

## 9. Installation & Environment Configuration

1. Clone the repository and install the locked dependencies:
   ```bash
   cd server && npm ci
   cd ../client && npm ci
   ```
2. Configure backend environment variables by copying `server/.env.example` to `server/.env`:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/incidentflow?retryWrites=true&w=majority
   JWT_SECRET=replace_with_a_long_random_secret_string_at_least_32_chars
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   ```
3. (Optional) Configure frontend environment variables by copying `client/.env.example` to `client/.env`. By default, Vite proxies `/api` to `http://localhost:5000`.

---

## 10. Running the Application

Start the backend API:
```bash
cd server
npm run dev
```

Start the frontend development server (in a separate terminal):
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 11. Database Setup & Demo Credentials (Development Only)

To populate sample users, incidents, comments, and activity logs into your configured MongoDB database:
```bash
cd server
npm run seed
```

> **Development-only demo credentials** (seeded by `server/src/seed/seedData.js`, default password `DemoPass123!` or `SEED_DEMO_PASSWORD`):
> - **Admin:** `admin@incidentflow.dev` / `DemoPass123!`
> - **Engineer (Platform):** `priya@incidentflow.dev` / `DemoPass123!`
> - **Engineer (Platform):** `rohan@incidentflow.dev` / `DemoPass123!`
> - **Engineer (Security):** `sneha@incidentflow.dev` / `DemoPass123!`

---

## 12. Testing Instructions

Run backend API integration tests (uses `mongodb-memory-server`; no configured MongoDB server is
needed, but the MongoDB binary is downloaded on the first run):
```bash
cd server
npm test
```

Run frontend component and form tests:
```bash
cd client
npm test
npm run build
```

GitHub Actions runs the backend tests, frontend tests, and production build on pushes
to `main` and pull requests.

---

## 13. Deployment

The Render Blueprint and setup steps are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
The live app still needs an Atlas connection string and a deployment from the Render
dashboard.

---

## 14. Code0 Development Experience

The required genuine Code0 VS Code Extension (`frigga.code0`) activities must be
recorded by the developer in [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md).

This repository does not claim any Code0 interaction that was not actually performed
in the Code0 extension. Record 3–5 entries containing the exact prompt, suggestion,
accepted/rejected changes, independent verification, and outcome.

---

## 15. Screenshots and Demo

No screenshots or live demonstration link are included yet. Before public submission,
add at least:

- Login/register
- Dashboard with sample data
- Incident list and filters
- Incident detail, comments, assignment, and activity history

The final application URL should be recorded here only after a live deployment is
verified.

**Live demo:** Not yet deployed.

---

## 16. Known Limitations & Future Improvements

- **Known Limitations:**
  - The app refreshes data through REST requests; it does not push live updates over WebSockets.
  - A hosted demo and screenshots still need to be added before submission.
  - Runtime persistence requires a MongoDB Atlas URI or local MongoDB installation in `server/.env`.
- **Future Improvements:**
  - WebSocket / Server-Sent Events (SSE) for live incident feed updates.
  - Email / Slack webhook notifications on `CRITICAL` incidents.
  - SLA timer tracking and Mean Time to Resolution (MTTR) metrics.
