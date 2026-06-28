# Syncora — Setup & Installation Guide

This guide provides step-by-step instructions to set up, configure, and run the Syncora platform on your local machine.

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed on your system:

- **Node.js** (v18 or higher recommended)
- **PostgreSQL** (v14 or higher)
- **Git**

---

## 🗄️ Step 1: Database Setup

Syncora requires a running PostgreSQL database.

1. Open your PostgreSQL terminal (`psql`) or a GUI tool like pgAdmin.

2. Create a new database for the project:

```sql
CREATE DATABASE syncora_db;
```

3. Keep track of your connection credentials (username, password, port). You will need these to construct your `DATABASE_URL` for the backend `.env` file.

> **Note:** You do not need to manually create tables. The backend includes an `initDb.js` script that automatically generates the required schema on startup/execution.

---

## ⚙️ Step 2: Backend Configuration

1. Open a terminal and navigate to the `backend` directory:

```bash
cd backend
```

2. Install the required Node.js dependencies:

```bash
npm install
```

3. Create a `.env` file in the root of the `backend` directory and populate it with the following variables:

```env
# Server Configuration
PORT=5000
FRONTEND_URL=http://localhost:5173

# Database Configuration (Replace with your actual PostgreSQL credentials)
DATABASE_URL=your_postgres_connection_string

# JWT Security
JWT_SECRET=your_super_secret_jwt_key

# Brevo Email API (For OTP & Workspace Invites)
API_KEY=your_brevo_api_key
SENDER_EMAIL=your_sender_email_address
```

4. Start the backend development server:

```bash
npm run dev
```

If configured correctly, the server will connect to the database, automatically generate the required tables, and listen on **port 5000**.

---

## 💻 Step 3: Frontend Configuration

1. Open a new terminal window/tab and navigate to the `frontend` directory:

```bash
cd frontend
```

2. Install the required React dependencies:

```bash
npm install
```

3. Create a `.env` file in the root of the `frontend` directory and add the backend API URL:

```env
VITE_API_URL=http://localhost:5000/api
```

4. Start the Vite development server:

```bash
npm run dev
```

---

## 🚀 Step 4: Accessing the Application

Once both servers are running successfully:

1. Open your web browser and navigate to:

```
http://localhost:5173
```

2. **To evaluate the app without creating an account:** Click the **"Continue as Guest"** button on the authentication page. This uses a pre-configured dummy account that bypasses the OTP email requirement.

3. **To test email functionality:** Register a new account with a valid email address to experience the Brevo OTP verification and Workspace Invite workflows.

---

## 🛑 Troubleshooting

**CORS Errors**
Ensure your frontend is running on `http://localhost:5173` and that the `FRONTEND_URL` in the backend `.env` matches this exactly.

**Database Connection Failed**
Double-check your `DATABASE_URL` formatting. It should follow this structure:

```
postgresql://user:password@host:port/dbname
```

**Emails Not Sending**
Verify that your Brevo account is active and that the `API_KEY` and `SENDER_EMAIL` values are pasted correctly without any extra spaces.
