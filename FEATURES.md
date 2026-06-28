# Syncora — Product Specification

> A collaborative workspace and task management platform for individuals and teams.

---

## 📖 Project Overview

Syncora is a collaborative workspace and task management platform designed to help individuals and teams organize projects, manage tasks, and collaborate efficiently. The application supports secure authentication, email verification, role-based permissions, workspace collaboration, task assignment, approval workflows, commenting, and activity tracking — built on a modern React frontend and a Node.js/Express backend.

---

## 🛠️ Technology Stack

### Frontend

| Technology | Purpose |
|------------|---------|
| **React** | UI Framework |
| **React Router v6** | Client-side Routing |
| **Tailwind CSS** | Styling |
| **Axios** | API Client |
| **React Hot Toast** | User Feedback / Notifications |
| **Heroicons** | Icon Library |

### Backend

| Technology | Purpose |
|------------|---------|
| **Node.js & Express.js** | Server Environment & Routing |
| **PostgreSQL** | Relational Data Persistence |
| **JWT (JSON Web Tokens)** | Authentication |
| **bcrypt** | Password Hashing |
| **Brevo Email API** | OTP & Workspace Invite Emails |

### Configuration

- Environment-based configuration using `.env` files.
- Separate frontend and backend environment variables.
- Sensitive credentials (JWT secret, database connection, email API keys) are strictly isolated from source code.

---

## 🗂️ Multi-Page Architecture

The frontend is implemented as a true multi-page React application using React Router.

| Route | Description |
|-------|-------------|
| `/login` & `/register` | Authentication pages |
| `/dashboard` | Global overview & command center |
| `/my-tasks` | Personal task board |
| `/workspace` | Team collaboration board |
| `/workspace/requests` | Admin access management |
| `/todo` | Dedicated task detail & discussion view |

---

## 🔒 Security

**Password Hashing**
Passwords are hashed using `bcrypt` before being stored in the database. Plain-text passwords are never persisted.

**Authentication Middleware**
Signed JWTs authenticate all API requests. Custom Express middleware validates each token, verifies its signature, and extracts the authenticated user's identity before any protected route is executed.

**CORS Policy**
Strict Cross-Origin Resource Sharing (CORS) policies are enforced and tied to environment variables, ensuring the API only accepts requests from trusted frontend origins.

**Route Protection**
The frontend intercepts unauthorized access and verifies token validity before rendering the application shell.

**Role-Based Access Control (RBAC)**
Backend endpoints are secured against unauthorized mutations using role-based authorization middleware.

**SQL Injection Prevention**
All database queries use parameterized SQL via `pg` (node-postgres), eliminating the risk of SQL injection attacks.

---

## 🏗️ Backend Architecture

The backend follows a layered architecture to separate concerns and ensure maintainability:

```
Client Request
      │
      ▼
Express Routes
      │
      ▼
  Controllers
      │
      ▼
Repository Layer
      │
      ▼
PostgreSQL Database
```

### Database Transactions

`BEGIN`, `COMMIT`, and `ROLLBACK` are explicitly used for complex mutations to maintain data integrity, specifically for:

- Accepting workspace invitations.
- Approving join requests (creating members and clearing queues simultaneously).
- Maintaining workspace consistency when removing users.

---

## ✨ Features

### 1. Authentication & Email Verification

Securely identify users and ensure authentic account creation.

- **Registration & Login:** Full account creation and JWT-based validation flow.
- **OTP Email Verification:** Integration with the Brevo API sends secure One-Time Passwords (OTPs) to verify user identity. A dedicated `otp_codes` table manages code lifecycle.
- **Guest Login:** A demo account bypasses registration, allowing evaluators and guests to instantly explore the platform.

---

### 2. Global Dashboard

Aggregate personal tasks and active workspaces into a single command center.

- **Workspace Overview:** Quick-access grid view of all joined workspaces, displaying names, descriptions, and the user's current role.
- **Personal Tasks:** Private tasks completely independent of any workspace.
- **Workspace Tasks:** Tasks created inside a workspace are shared among authorized members and follow the workspace permission model.

---

### 3. Role-Based Access Control (RBAC)

Enforce organizational hierarchy within collaborative environments.

| Role | Permissions |
|------|-------------|
| **OWNER** | Ultimate authority. Cannot leave or be removed without transferring ownership or deleting the workspace. |
| **ADMIN** | Invite members, approve/reject join requests, remove members, delete team tasks, approve pending member tasks. |
| **MEMBER** | View tasks, create tasks (enter Pending Approval state), comment, and update task progress. |

---

### 4. Invitation & Request Engine

Provide secure pathways for onboarding team members.

- **Secure Email Invitations:** Admins can bulk-invite users via comma-separated emails. The backend generates unique, secure invite tokens and delivers branded HTML emails via the Brevo API.
- **Universal Join Codes:** Each workspace generates a shareable join code/link for open access.
- **The Waiting Room:** Users joining via a Universal Link are placed in a pending queue. Admins review and Approve or Reject requests from a dedicated UI panel.

---

### 5. Task & Todo Management

The core productivity driver for both personal and team goals.

- **Full CRUD Operations:** Create, Read, Update, and Delete tasks securely.
- **Task Properties:**

| Property | Values |
|----------|--------|
| Priority | `HIGH`, `MEDIUM`, `LOW` |
| Status | `PENDING`, `IN_PROGRESS`, `COMPLETED` |
| Due Date | ISO date/time |
| Assignment | All members, specific user, or unassigned |

- **Admin Approval Workflow:** Tasks created by standard members are flagged as "Pending Approval" and must be validated by an Admin before becoming active.

---

### 6. Search & Filtering

Allow users to quickly parse large amounts of task data.

- **Filter by Status:** Isolate tasks by Pending, In Progress, or Completed.
- **Filter by Assignee:** Toggle between All Tasks and My Tasks.
- **Filter by Priority:** Isolate High, Medium, or Low priority items.
- **Dynamic Sorting:** Sort by Newest First, Highest Priority, or Due Date.

---

### 7. Collaboration & Communication

Keep project discussions contextually attached to the work.

- **Dedicated Task Pages:** Each task navigates to an isolated detail page loaded dynamically via query parameters.
- **Task Discussions:** Users post comments directly on task pages. Each comment displays the author's name, avatar, and formatted timestamp.
- **Activity Tracking:** High-level lifecycle logs display when a task was created, updated, or marked completed.

---

### 8. Error Handling & Performance

Ensure a robust, crash-resistant user experience.

- **Optimistic UI Updates:** Actions like deleting a task or changing a status instantly update React state for a snappy feel, silently syncing with the database in the background.
- **Form & Field Validation:** Strict frontend and backend validation on all required fields.
- **Graceful API Feedback:** Toast-based notifications (`react-hot-toast`) for successful mutations, and user-friendly error messages for invalid authentications or unauthorized routes.

---

## 🚀 Project Highlights

- [x] Secure JWT Authentication
- [x] OTP Email Verification (Brevo API)
- [x] Guest / Demo Login
- [x] Custom Express Authentication Middlewares
- [x] Multi-Page React Application
- [x] RESTful Express Backend
- [x] PostgreSQL Database with Transaction Logic
- [x] Role-Based Access Control (RBAC)
- [x] Workspace Collaboration
- [x] Admin Approval Workflows
- [x] Advanced Task Assignment
- [x] Task Comments & Discussions
- [x] Activity Logs
- [x] Responsive, Modern Tailwind UI

---

## 📌 Conclusion

Syncora extends the traditional Todo application into a full collaborative workspace platform by combining secure authentication, role-based access control, workspace management, structured task workflows, approval pipelines, comments, and activity tracking. The project demonstrates modern full-stack development practices using React, Express.js, PostgreSQL, and RESTful APIs while maintaining a modular and scalable architecture.
