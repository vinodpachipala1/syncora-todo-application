# Syncora API Documentation

> **Base URL:** `/api`
> **Authentication:** Bearer token (JWT) via `Authorization: Bearer <token>` header
> **Content-Type:** `application/json`

---

## Table of Contents

1. [Authentication](#1-authentication)
2. [Todos (Tasks)](#2-todos-tasks)
3. [Comments](#3-comments)
4. [Workspaces](#4-workspaces)
5. [Error Reference](#5-error-reference)
6. [Data Models](#6-data-models)

---

## 1. Authentication

All auth routes are prefixed with `/api/auth`.

---

### POST `/auth/send-otp`

Sends a 6-digit OTP to the provided email address. The OTP is valid for **15 minutes**. If the email is already registered, the request is rejected.

**Request Body**

| Field   | Type   | Required | Description              |
|---------|--------|----------|--------------------------|
| `email` | string | Yes      | Recipient email address  |
| `fname` | string | Yes      | First name (used in email greeting) |

**Example Request**

```json
{
  "email": "jane@example.com",
  "fname": "Jane"
}
```

**Responses**

| Status | Body |
|--------|------|
| `200` | `{ "msg": "OTP sent successfully" }` |
| `400` | `{ "error": "Email already registered" }` |
| `500` | `{ "error": "Failed to send OTP" }` |

---

### POST `/auth/verify-otp`

Verifies the OTP entered by the user against the stored code for that email.

**Request Body**

| Field   | Type   | Required | Description         |
|---------|--------|----------|---------------------|
| `email` | string | Yes      | Email address       |
| `otp`   | string | Yes      | 6-digit OTP code    |

**Example Request**

```json
{
  "email": "jane@example.com",
  "otp": "482910"
}
```

**Responses**

| Status | Body |
|--------|------|
| `200` | `{ "msg": "OTP verified successfully" }` |
| `400` | `{ "error": "OTP expired or not found" }` |
| `400` | `{ "error": "Invalid OTP" }` |
| `400` | `{ "error": "OTP expired" }` |
| `500` | `{ "error": "Failed to verify OTP" }` |

---

### POST `/auth/register`

Completes user registration after OTP verification. Hashes the password, creates the user, deletes the OTP record, and returns a JWT valid for **7 days**.

**Request Body**

| Field      | Type   | Required | Description       |
|------------|--------|----------|-------------------|
| `fname`    | string | Yes      | First name        |
| `lname`    | string | Yes      | Last name         |
| `email`    | string | Yes      | Email address     |
| `password` | string | Yes      | Plain-text password (hashed server-side with bcrypt, salt rounds: 10) |

**Example Request**

```json
{
  "fname": "Jane",
  "lname": "Doe",
  "email": "jane@example.com",
  "password": "MySecurePass123"
}
```

**Responses**

| Status | Body |
|--------|------|
| `201` | `{ "msg": "Registration successful", "token": "<jwt>" }` |
| `500` | `{ "error": "Registration failed" }` |

---

### POST `/auth/login`

Authenticates an existing user by email and password. Returns a JWT valid for **7 days**.

**Request Body**

| Field      | Type   | Required | Description   |
|------------|--------|----------|---------------|
| `email`    | string | Yes      | Email address |
| `password` | string | Yes      | Password      |

**Example Request**

```json
{
  "email": "jane@example.com",
  "password": "MySecurePass123"
}
```

**Responses**

| Status | Body |
|--------|------|
| `200` | `{ "token": "<jwt>" }` |
| `400` | `{ "error": "Invalid credentials" }` (wrong email or password) |
| `500` | `{ "error": "Server error during login" }` |

---

### GET `/auth/guest`

Logs in as a shared Guest Reviewer account. Creates the guest user if it doesn't exist. Returns a JWT valid for **1 day**.

**No request body required.**

**Responses**

| Status | Body |
|--------|------|
| `200` | `{ "token": "<jwt>", "message": "Logged in as Guest" }` |
| `500` | `{ "error": "Server error during guest login" }` |

---

### GET `/auth/verify`

🔒 **Requires Authentication**

Validates the JWT in the Authorization header and returns the authenticated user's basic info.

**Responses**

| Status | Body |
|--------|------|
| `200` | `{ "valid": true, "user": { "id": "<uuid>", "email": "<email>" } }` |
| `401` | Unauthorized (invalid or missing token) |

---

## 2. Todos (Tasks)

All todo routes are prefixed with `/api/todos`. All routes require authentication. Routes with `/:id` additionally require `authorizeTaskAccess` — the requesting user must be the task owner, an assigned member, or a workspace admin.

---

### GET `/todos`

🔒 **Requires Authentication**

Fetches tasks for the authenticated user. If a `workspaceId` query parameter is provided, returns all tasks for that workspace (any member can view them). Otherwise, returns the user's personal tasks.

**Query Parameters**

| Param         | Type   | Required | Description                             |
|---------------|--------|----------|-----------------------------------------|
| `workspaceId` | string | No       | Workspace UUID — omit for personal tasks |

**Personal Task Response (no workspaceId)**

Returns tasks where the user is the `owner_id` or `assigned_to`, with no `workspace_id`.

```json
[
  {
    "id": "uuid",
    "title": "Design homepage",
    "description": "...",
    "status": "TODO",
    "priority": "HIGH",
    "due_date": "2025-08-01T00:00:00.000Z",
    "owner_id": "uuid",
    "workspace_id": null,
    "assigned_to": null,
    "assign_all": false,
    "is_approved": true,
    "created_at": "...",
    "updated_at": "..."
  }
]
```

**Workspace Task Response (with workspaceId)**

Includes joined `creator_name` and `assignee_name` fields.

```json
[
  {
    "id": "uuid",
    "title": "Fix auth bug",
    "creator_name": "Jane Doe",
    "assignee_name": "Bob Smith",
    ...
  }
]
```

**Responses**

| Status | Body |
|--------|------|
| `200` | Array of task objects |
| `500` | `{ "error": "Failed to fetch tasks" }` |

---

### POST `/todos`

🔒 **Requires Authentication**

Creates a new task. Tasks created by workspace **MEMBERs** are not approved by default (`is_approved: false`) and require admin approval before they appear as active. Tasks created by workspace **ADMINs** or for personal use are auto-approved.

**Request Body**

| Field         | Type    | Required | Description                                           |
|---------------|---------|----------|-------------------------------------------------------|
| `title`       | string  | Yes      | Task title                                            |
| `description` | string  | No       | Task description                                      |
| `priority`    | string  | No       | `LOW`, `MEDIUM`, or `HIGH`                           |
| `due_date`    | string  | No       | ISO 8601 date string                                  |
| `workspaceId` | string  | No       | Workspace UUID — omit for personal task               |
| `assignedTo`  | string  | No       | User UUID to assign task to (ignored if `assignAll` is true) |
| `assignAll`   | boolean | No       | If `true`, assigns the task to all workspace members  |

**Example Request**

```json
{
  "title": "Fix login bug",
  "description": "Users can't log in on mobile",
  "priority": "HIGH",
  "due_date": "2025-08-15",
  "workspaceId": "ws-uuid",
  "assignedTo": "user-uuid",
  "assignAll": false
}
```

**Responses**

| Status | Body |
|--------|------|
| `201` | Newly created task object |
| `400` | `{ "error": "Title is required" }` |
| `500` | `{ "error": "Failed to create task" }` |

---

### GET `/todos/:id`

🔒 **Requires Authentication + Task Access**

Fetches a single task by its ID.

**Path Parameters**

| Param | Type   | Description |
|-------|--------|-------------|
| `id`  | string | Task UUID   |

**Responses**

| Status | Body |
|--------|------|
| `200` | Task object |
| `404` | `{ "error": "Task not found" }` |
| `500` | `{ "error": "Failed to fetch task" }` |

---

### PUT `/todos/:id`

🔒 **Requires Authentication + Task Access**

Updates task details. All fields are optional — only provided fields are updated (uses `COALESCE` under the hood).

**Path Parameters**

| Param | Type   | Description |
|-------|--------|-------------|
| `id`  | string | Task UUID   |

**Request Body**

| Field         | Type   | Required | Description                        |
|---------------|--------|----------|------------------------------------|
| `title`       | string | No       | New title                          |
| `description` | string | No       | New description                    |
| `status`      | string | No       | `PENDING`, `IN_PROGRESS`, or `COMPLETED`  |
| `priority`    | string | No       | `LOW`, `MEDIUM`, or `HIGH`        |
| `due_date`    | string | No       | New due date (ISO 8601)            |

**Responses**

| Status | Body |
|--------|------|
| `200` | Updated task object |
| `404` | `{ "error": "Task not found" }` |
| `500` | `{ "error": "Failed to update task" }` |

---

### DELETE `/todos/:id`

🔒 **Requires Authentication + Task Access**

Deletes a task permanently.

- For **personal tasks**: only the task owner can delete.
- For **workspace tasks**: the task owner or a workspace ADMIN can delete. Other members receive a `403`.

**Path Parameters**

| Param | Type   | Description |
|-------|--------|-------------|
| `id`  | string | Task UUID   |

**Responses**

| Status | Body |
|--------|------|
| `200` | `{ "message": "Task deleted successfully" }` |
| `403` | `{ "error": "Only the task owner or a Workspace Admin can delete this task." }` |
| `404` | `{ "error": "Task not found" }` |
| `500` | `{ "error": "Failed to delete task" }` |

---

### PUT `/todos/:id/approve`

🔒 **Requires Authentication + Task Access + Workspace ADMIN role**

Approves a pending workspace task. Only workspace ADMINs can approve. Sets `is_approved = true` on the task.

**Path Parameters**

| Param | Type   | Description |
|-------|--------|-------------|
| `id`  | string | Task UUID   |

**Responses**

| Status | Body |
|--------|------|
| `200` | Updated task object with `is_approved: true` |
| `403` | `{ "error": "Only Admins can approve tasks." }` |
| `404` | `{ "error": "Task not found" }` |
| `500` | `{ "error": "Failed to approve task" }` |

---

## 3. Comments

All comment routes are prefixed with `/api/comments`. All routes require authentication.

---

### GET `/comments/:todoId`

🔒 **Requires Authentication**

Fetches all comments for a given task, ordered by creation time (oldest first). Each comment includes the commenter's name.

**Path Parameters**

| Param    | Type   | Description |
|----------|--------|-------------|
| `todoId` | string | Task UUID   |

**Response**

```json
[
  {
    "id": "comment-uuid",
    "content": "Looks good, merging soon.",
    "created_at": "2025-07-20T10:30:00.000Z",
    "user_name": "Jane Doe"
  }
]
```

**Responses**

| Status | Body |
|--------|------|
| `200` | Array of comment objects |
| `500` | `{ "error": "Failed to fetch comments" }` |

---

### POST `/comments`

🔒 **Requires Authentication**

Creates a new comment on a task. Returns the full updated comment list for the task after insertion.

**Request Body**

| Field     | Type   | Required | Description        |
|-----------|--------|----------|--------------------|
| `todoId`  | string | Yes      | Task UUID          |
| `content` | string | Yes      | Comment text (cannot be empty or whitespace) |

**Example Request**

```json
{
  "todoId": "task-uuid",
  "content": "This is ready for review."
}
```

**Responses**

| Status | Body |
|--------|------|
| `201` | Updated array of all comments for the task |
| `400` | `{ "error": "Comment cannot be empty" }` |
| `500` | `{ "error": "Failed to post comment" }` |

---

## 4. Workspaces

All workspace routes are prefixed with `/api/workspaces`. All routes require authentication. Routes with `/:workspaceId` additionally require `authorizeWorkspaceAccess`, parameterized by minimum role (`MEMBER` or `ADMIN`).

---

### GET `/workspaces`

🔒 **Requires Authentication**

Returns all workspaces the authenticated user belongs to (as any role), ordered by creation date descending.

**Response**

```json
[
  {
    "id": "ws-uuid",
    "name": "Frontend Team",
    "description": "UI/UX squad",
    "owner_id": "user-uuid",
    "join_code": "a3f9c1",
    "created_at": "...",
    "role": "ADMIN"
  }
]
```

**Responses**

| Status | Body |
|--------|------|
| `200` | Array of workspace objects (includes `role` of current user) |
| `500` | `{ "error": "Failed to fetch workspaces" }` |

---

### POST `/workspaces`

🔒 **Requires Authentication**

Creates a new workspace. The creator is automatically added as a member with the `ADMIN` role, and a unique `join_code` is generated.

**Request Body**

| Field         | Type   | Required | Description          |
|---------------|--------|----------|----------------------|
| `name`        | string | Yes      | Workspace name       |
| `description` | string | No       | Optional description |

**Example Request**

```json
{
  "name": "Backend Squad",
  "description": "API and infra team"
}
```

**Responses**

| Status | Body |
|--------|------|
| `201` | Newly created workspace object |
| `400` | `{ "error": "Workspace name is required" }` |
| `500` | `{ "error": "Failed to create workspace" }` |

---

### GET `/workspaces/:workspaceId`

🔒 **Requires Authentication + MEMBER role**

Fetches detailed info for a specific workspace. Includes the owner's name/email and the current user's role.

**Path Parameters**

| Param         | Type   | Description    |
|---------------|--------|----------------|
| `workspaceId` | string | Workspace UUID |

**Response**

```json
{
  "id": "ws-uuid",
  "name": "Frontend Team",
  "description": "...",
  "owner_id": "user-uuid",
  "join_code": "a3f9c1",
  "owner_name": "Jane Doe",
  "owner_email": "jane@example.com",
  "current_user_role": "ADMIN",
  "created_at": "..."
}
```

**Responses**

| Status | Body |
|--------|------|
| `200` | Workspace detail object |
| `400` | `{ "error": "Workspace ID is missing" }` |
| `404` | `{ "error": "Workspace not found or access denied" }` |
| `500` | `{ "error": "Failed to fetch workspace details" }` |

---

### POST `/workspaces/join`

🔒 **Requires Authentication**

Processes a workspace invitation or join code. Handles two flows:

**Flow 1 — Join Code** (`token` is a 12-character hex join code):
- If already a member → returns confirmation.
- If a pending request already exists → returns pending status.
- Otherwise → creates a join request (requires admin approval via `PUT /workspaces/:workspaceId/requests/:requestId`).

**Flow 2 — Invite Token** (`token` is a 64-character hex email invite token):
- Validates token is `PENDING` and not expired (48-hour window).
- Verifies logged-in user's email matches the invite's target email.
- Adds the user as a `MEMBER` and marks the invite `ACCEPTED`.

**Request Body**

| Field   | Type   | Required | Description                            |
|---------|--------|----------|----------------------------------------|
| `token` | string | Yes      | Join code or invite token from email  |

**Responses**

| Status | Body |
|--------|------|
| `200` | `{ "message": "Successfully joined the workspace!", "workspaceId": "..." }` |
| `200` | `{ "message": "Request sent to join ...", "isPending": true }` |
| `200` | `{ "message": "You are already a member!", "workspaceId": "..." }` |
| `400` | `{ "error": "No invite token provided" }` |
| `400` | `{ "error": "Invite is expired or no longer valid." }` |
| `400` | `{ "error": "This invite link has already been used." }` |
| `403` | `{ "error": "This invite was sent to <email>, but you are logged in as <email>." }` |
| `404` | `{ "error": "Invalid invite link" }` |
| `500` | `{ "error": "Failed to process invitation" }` |

---

### POST `/workspaces/:workspaceId/invite`

🔒 **Requires Authentication + ADMIN role**

Sends email invitations to one or more email addresses. Accepts a comma-separated list. Invites expire after **48 hours**.

Per-email logic:
- Already a member → counted as `alreadyMembers`, skipped.
- Pending invite already exists → counted as `skipped`, existing link returned.
- New invite → sends email, counted as `sent`.

**Path Parameters**

| Param         | Type   | Description    |
|---------------|--------|----------------|
| `workspaceId` | string | Workspace UUID |

**Request Body**

| Field   | Type   | Required | Description                                         |
|---------|--------|----------|-----------------------------------------------------|
| `email` | string | Yes      | Single email or comma-separated list of emails     |

**Example Request**

```json
{
  "email": "alice@example.com, bob@example.com"
}
```

**Responses**

| Status | Body |
|--------|------|
| `200` | `{ "message": "Processed 2 invites. Sent: 1, Skipped: 1, Already Members: 0" }` |
| `200` | `{ "message": "User is already in this workspace.", "alreadyMember": true }` (single email only) |
| `200` | `{ "message": "Invite already pending. Reminder sent.", "reminder": true, "inviteLink": "..." }` (single email only) |
| `400` | `{ "error": "At least one email is required" }` |
| `400` | `{ "error": "No valid emails provided" }` |
| `500` | `{ "error": "Failed to send bulk invites" }` |

---

### GET `/workspaces/:workspaceId/members`

🔒 **Requires Authentication + MEMBER role**

Returns all members of the workspace with their roles.

**Path Parameters**

| Param         | Type   | Description    |
|---------------|--------|----------------|
| `workspaceId` | string | Workspace UUID |

**Response**

```json
[
  {
    "id": "user-uuid",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "ADMIN"
  },
  {
    "id": "user-uuid-2",
    "name": "Bob Smith",
    "email": "bob@example.com",
    "role": "MEMBER"
  }
]
```

**Responses**

| Status | Body |
|--------|------|
| `200` | Array of member objects |
| `500` | `{ "error": "Failed to fetch workspace members" }` |

---

### GET `/workspaces/:workspaceId/requests`

🔒 **Requires Authentication + ADMIN role**

Returns all pending join requests for the workspace (from the join code flow), ordered oldest first.

**Path Parameters**

| Param         | Type   | Description    |
|---------------|--------|----------------|
| `workspaceId` | string | Workspace UUID |

**Response**

```json
[
  {
    "request_id": "req-uuid",
    "name": "Charlie Brown",
    "email": "charlie@example.com",
    "created_at": "2025-07-20T09:00:00.000Z"
  }
]
```

**Responses**

| Status | Body |
|--------|------|
| `200` | Array of pending request objects |
| `500` | `{ "error": "Failed to fetch join requests" }` |

---

### PUT `/workspaces/:workspaceId/requests/:requestId`

🔒 **Requires Authentication + ADMIN role**

Approves or rejects a pending join request. On approval, the user is added as a `MEMBER`. The operation runs inside a database transaction.

**Path Parameters**

| Param         | Type   | Description        |
|---------------|--------|--------------------|
| `workspaceId` | string | Workspace UUID     |
| `requestId`   | string | Join request UUID  |

**Request Body**

| Field    | Type   | Required | Description                    |
|----------|--------|----------|--------------------------------|
| `action` | string | Yes      | `APPROVE` or `REJECT`          |

**Responses**

| Status | Body |
|--------|------|
| `200` | `{ "message": "Request approved successfully." }` or `"Request rejected successfully."` |
| `400` | `{ "error": "Invalid action" }` |
| `500` | `{ "error": "Failed to process request" }` |

---

### DELETE `/workspaces/:workspaceId/leave`

🔒 **Requires Authentication + MEMBER role**

Removes the authenticated user from the workspace. The workspace **owner** cannot leave — they must transfer ownership or delete the workspace.

Removing a member also clears their join request history so they can re-apply in the future.

**Path Parameters**

| Param         | Type   | Description    |
|---------------|--------|----------------|
| `workspaceId` | string | Workspace UUID |

**Responses**

| Status | Body |
|--------|------|
| `200` | `{ "message": "Successfully left the workspace" }` |
| `400` | `{ "error": "Owner cannot leave without transferring ownership or deleting the workspace" }` |
| `500` | `{ "error": "Failed to leave workspace" }` |

---

### DELETE `/workspaces/:workspaceId`

🔒 **Requires Authentication + ADMIN role**

Permanently deletes the workspace and all associated data.

**Path Parameters**

| Param         | Type   | Description    |
|---------------|--------|----------------|
| `workspaceId` | string | Workspace UUID |

**Responses**

| Status | Body |
|--------|------|
| `200` | `{ "message": "Workspace deleted successfully" }` |
| `500` | `{ "error": "Failed to delete workspace" }` |

---

### PUT `/workspaces/:workspaceId`

🔒 **Requires Authentication + ADMIN role**

Updates the workspace name and/or description.

**Path Parameters**

| Param         | Type   | Description    |
|---------------|--------|----------------|
| `workspaceId` | string | Workspace UUID |

**Request Body**

| Field         | Type   | Required | Description          |
|---------------|--------|----------|----------------------|
| `name`        | string | Yes      | New workspace name   |
| `description` | string | No       | New description      |

**Responses**

| Status | Body |
|--------|------|
| `200` | Updated workspace object |
| `400` | `{ "error": "Name is required" }` |
| `500` | `{ "error": "Failed to update workspace details" }` |

---

### DELETE `/workspaces/:workspaceId/members/:memberId`

🔒 **Requires Authentication + ADMIN role**

Removes a specific member from the workspace. The workspace **owner** cannot be removed. Clears the removed member's join request history so they can re-apply later.

**Path Parameters**

| Param         | Type   | Description      |
|---------------|--------|------------------|
| `workspaceId` | string | Workspace UUID   |
| `memberId`    | string | Target user UUID |

**Responses**

| Status | Body |
|--------|------|
| `200` | `{ "message": "Member removed successfully" }` |
| `400` | `{ "error": "Cannot remove the workspace owner" }` |
| `500` | `{ "error": "Failed to remove member" }` |

---

### PATCH `/workspaces/:workspaceId/members/:memberId/role`

🔒 **Requires Authentication + ADMIN role**

Updates the role of a workspace member. Valid roles are `ADMIN` and `MEMBER`. The workspace owner's role cannot be changed.

**Path Parameters**

| Param         | Type   | Description      |
|---------------|--------|------------------|
| `workspaceId` | string | Workspace UUID   |
| `memberId`    | string | Target user UUID |

**Request Body**

| Field  | Type   | Required | Description             |
|--------|--------|----------|-------------------------|
| `role` | string | Yes      | `ADMIN` or `MEMBER`     |

**Responses**

| Status | Body |
|--------|------|
| `200` | Updated workspace member object |
| `400` | `{ "error": "Invalid role provided" }` |
| `400` | `{ "error": "Cannot modify the role of the workspace owner" }` |
| `500` | `{ "error": "Failed to update member role" }` |

---

## 5. Error Reference

### Common HTTP Status Codes

| Code  | Meaning                                                              |
|-------|----------------------------------------------------------------------|
| `200` | Success                                                              |
| `201` | Resource created successfully                                        |
| `400` | Bad request — missing or invalid input                              |
| `401` | Unauthorized — missing or invalid JWT                               |
| `403` | Forbidden — authenticated but insufficient permissions              |
| `404` | Resource not found                                                   |
| `500` | Internal server error                                                |

### Authentication Errors

All protected routes return `401` if the JWT is missing, expired, or tampered with. The `authorizeWorkspaceAccess` and `authorizeTaskAccess` middlewares return `403` if the user does not have the required role or ownership.

---

## 6. Data Models

### User

| Field           | Type      | Description                        |
|-----------------|-----------|------------------------------------|
| `id`            | UUID      | Primary key                        |
| `name`          | string    | Full name                          |
| `email`         | string    | Unique, lowercased                 |
| `password_hash` | string    | bcrypt hash                        |
| `created_at`    | timestamp |                                    |

### Todo (Task)

| Field          | Type      | Description                                            |
|----------------|-----------|--------------------------------------------------------|
| `id`           | UUID      | Primary key                                            |
| `title`        | string    | Task title                                             |
| `description`  | string    | Optional description                                   |
| `status`       | string    | `PENDING` \| `IN_PROGRESS` \| `COMPLETED` (default: `PENDING`) |
| `priority`     | string    | `LOW` \| `MEDIUM` \| `HIGH` (default: `MEDIUM`)       |
| `due_date`     | timestamp | Optional deadline                                      |
| `owner_id`     | UUID      | FK → `users.id` (creator)                             |
| `workspace_id` | UUID      | FK → `workspaces.id` (null for personal tasks)        |
| `assigned_to`  | UUID      | FK → `users.id` (null if `assign_all` is true)        |
| `assign_all`   | boolean   | If true, task is visible to all workspace members     |
| `is_approved`  | boolean   | False for tasks created by workspace MEMBERs          |
| `created_at`   | timestamp |                                                        |
| `updated_at`   | timestamp |                                                        |

### Comment

| Field        | Type      | Description              |
|--------------|-----------|--------------------------|
| `id`         | UUID      | Primary key              |
| `todo_id`    | UUID      | FK → `todos.id`          |
| `user_id`    | UUID      | FK → `users.id`          |
| `content`    | string    | Comment body             |
| `edited_at`  | timestamp | Set when comment is edited (nullable) |
| `created_at` | timestamp |                          |

### Workspace

| Field         | Type      | Description                         |
|---------------|-----------|-------------------------------------|
| `id`          | UUID      | Primary key                         |
| `name`        | string    | Workspace name                      |
| `description` | string    | Optional description                |
| `owner_id`    | UUID      | FK → `users.id`                     |
| `join_code`   | string    | 12-char hex code for join requests  |
| `created_at`  | timestamp |                                     |

### Workspace Member

| Field          | Type      | Description                   |
|----------------|-----------|-------------------------------|
| `workspace_id` | UUID      | FK → `workspaces.id`          |
| `user_id`      | UUID      | FK → `users.id`               |
| `role`         | string    | `ADMIN` \| `MEMBER` (default: `MEMBER`) |
| `joined_at`    | timestamp |                               |

### Workspace Invite

| Field          | Type      | Description                          |
|----------------|-----------|--------------------------------------|
| `id`           | UUID      | Primary key                          |
| `workspace_id` | UUID      | FK → `workspaces.id`                 |
| `email`        | string    | Invited email address                |
| `token`        | string    | 64-char hex token                    |
| `status`       | string    | `PENDING` \| `ACCEPTED` \| `EXPIRED`        |
| `expires_at`   | timestamp | 48 hours from creation               |

### Workspace Request (Join via Code)

| Field          | Type      | Description                           |
|----------------|-----------|---------------------------------------|
| `id`           | UUID      | Primary key                           |
| `workspace_id` | UUID      | FK → `workspaces.id`                  |
| `user_id`      | UUID      | FK → `users.id`                       |
| `status`       | string    | `PENDING` \| `APPROVED` \| `REJECTED` |
| `created_at`   | timestamp |                                       |


