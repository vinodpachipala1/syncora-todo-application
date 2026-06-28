# 🚀 Syncora

> **A collaborative workspace and task management platform built with React, Node.js, Express.js, and PostgreSQL.**

---

## 🌐 Live Demo
🔗 https://syncora-todo-application.vercel.app

## 🎯 Assignment Fulfillment Checklist

This project was built to strictly adhere to the requirements of the Developer Assignment:

- [x] **React Frontend:** Implemented a robust React application.
- [x] **Multi-Page Architecture:** Built with React Router v6 to function as a multi-page application, not a single-page app (SPA).
- [x] **Todo List Page:** Implemented a global dashboard and personal task board for viewing and filtering all tasks.
- [x] **Single Todo Item Page:** Implemented a dedicated detail page (`/todo?id=xxx`) that receives the task ID via query parameters and displays comprehensive task data, history, and discussions.
- [x] **Node.js/Express Backend:** Built a secure, modular REST API.
- [x] **CRUD APIs:** Full Create, Read, Update, and Delete operations implemented for Tasks (Todos).
- [x] **Database Persistence:** Data is securely stored in a relational PostgreSQL database.
- [x] **Documentation:** Thoroughly documented across multiple `.md` files within the repository.

---

## ⭐ Features

- Secure Authentication
- OTP Email Verification
- Guest Login
- Workspace Collaboration
- Role-Based Access Control
- Invitation System
- Join Requests
- Task Assignment
- Task Discussions
- Activity Tracking
- Search & Filtering
- Responsive UI

➡️ See **[FEATURES.md](./FEATURES.md)** for complete documentation.

---

## 📚 Documentation Directory

| File            | Description                                                                 |
| --------------- | --------------------------------------------------------------------------- |
| **[FEATURES.md](./FEATURES.md)**| Complete feature specification, security, and business logic.               |
| **[API.md](./API.md)**      | Backend REST APIs, endpoints, request/response examples, and API usage.     |
| **[SETUP.md](./SETUP.md)**    | Detailed installation guide, environment configuration, and database setup. |

---

## 📸 Screenshots

### Login
![Login](screenshots/login.png)

### Dashboard
![Dashboard](screenshots/dashboard.png)

### My Tasks
![My Tasks](screenshots/my-tasks.png)

### Workspace Dashboard
![Workspace Dashboard](screenshots/workspace.png)

### Task Details
![Task Details](screenshots/task-details.png)

### Member Management
![Member Management](screenshots/members.png)

### Pending Join Requests
![Pending Requests](screenshots/requests.png)

---

## 🛠️ Tech Stack

- **Frontend:** React.js, React Router v6, Tailwind CSS, Axios, Heroicons, react-hot-toast.
- **Backend:** Node.js, Express.js, PostgreSQL (pg), jsonwebtoken, bcrypt, Brevo API.

---

## 📂 Project Structure

```text
Todo application
│
├── backend
│   ├── config
│   │   ├── db.js
│   │   └── initDb.js
│   ├── controllers
│   │   ├── authController.js
│   │   ├── commentController.js
│   │   ├── todoController.js
│   │   └── workspaceController.js
│   ├── middlewares
│   │   └── authMiddleware.js
│   ├── repositories
│   │   ├── authRepository.js
│   │   ├── commentRepository.js
│   │   ├── todoRepository.js
│   │   ├── userRepository.js
│   │   └── workspaceRepository.js
│   ├── routes
│   │   ├── auth.js
│   │   ├── comments.js
│   │   ├── todos.js
│   │   └── workspaces.js
│   ├── utils
│   │   └── mailer.js
│   └── server.js
│
└── frontend
    ├── public
    ├── src
    │   ├── assets
    │   ├── components
    │   │   └── ProtectedRoute.jsx
    │   ├── layouts
    │   │   └── MainLayout.jsx
    │   ├── pages
    │   │   ├── Dashboard.jsx
    │   │   ├── Join.jsx
    │   │   ├── Login.jsx
    │   │   ├── MyTasks.jsx
    │   │   ├── Register.jsx
    │   │   ├── TodoDetail.jsx
    │   │   ├── Workspace.jsx
    │   │   ├── WorkspaceRequests.jsx
    │   │   └── Workspaces.jsx
    │   ├── App.css
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    └── index.html
```

---

## 🏗️ System Architecture

```text
React Frontend
      │
      ▼
   REST API
      │
      ▼
  Express.js
      │
      ▼
Repository Layer
      │
      ▼
PostgreSQL Database
```

---


## 🚀 Quick Start Guide

For detailed setup instructions, environment configuration, and database initialization, please refer to **SETUP.md**.

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd Todo application
```

### 2. Backend Initialization

Navigate to the backend directory and install the required dependencies:

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
DATABASE_URL=your_postgres_connection_string
JWT_SECRET=your_super_secret_jwt_key
API_KEY=your_brevo_api_key
SENDER_EMAIL=your_email_ID
FRONTEND_URL=http://localhost:5173
```

Start the backend server:

```bash
node server.js
```

### 3. Frontend Initialization

Navigate to the frontend directory and install the required dependencies:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend directory:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

---

## 👨‍💻 Author

**Vinod Pachipala**

Developed as part of the Ziptrrip Developer Assignment – Challenge 2.
