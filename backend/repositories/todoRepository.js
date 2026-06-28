import pool from '../config/db.js';


// Get User Role in Workspace
export const getUserWorkspaceRole = async (workspaceId, userId) => {
    const result = await pool.query(
        'SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
        [workspaceId, userId]
    );

    return result.rows[0]?.role || null;
};


// Create a New Task
export const create = async (title, description, priority, dueDate, ownerId, workspaceId = null, assignedTo = null, assignAll = false, isApproved = true) => {
    const result = await pool.query(
        `INSERT INTO todos (title, description, priority, due_date, owner_id, workspace_id, assigned_to, assign_all, is_approved)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [title, description, priority, dueDate, ownerId, workspaceId, assignedTo, assignAll, isApproved]
    );

    return result.rows[0];
};


// Get Personal Tasks
export const getPersonalTodos = async (userId) => {
    const result = await pool.query(
        `SELECT * FROM todos
         WHERE (owner_id = $1 OR assigned_to = $1)
         AND workspace_id IS NULL
         ORDER BY created_at DESC`,
        [userId]
    );

    return result.rows;
};


// Get Workspace Tasks
export const getWorkspaceTodos = async (workspaceId) => {
    const result = await pool.query(
        `SELECT t.*, u.name AS creator_name, a.name AS assignee_name
         FROM todos t
         JOIN users u ON t.owner_id = u.id
         LEFT JOIN users a ON t.assigned_to = a.id
         WHERE t.workspace_id = $1
         ORDER BY t.created_at DESC`,
        [workspaceId]
    );

    return result.rows;
};


// Get Task by ID
export const findById = async (id) => {
    const result = await pool.query(
        'SELECT * FROM todos WHERE id = $1',
        [id]
    );

    return result.rows[0];
};


// Update Task Details
export const update = async (id, title, description, status, priority, dueDate) => {
    const result = await pool.query(
        `UPDATE todos
         SET title = COALESCE($1, title),
             description = COALESCE($2, description),
             status = COALESCE($3, status),
             priority = COALESCE($4, priority),
             due_date = COALESCE($5, due_date),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $6
         RETURNING *`,
        [title, description, status, priority, dueDate, id]
    );

    return result.rows[0];
};


// Delete Task
export const remove = async (id) => {
    await pool.query(
        'DELETE FROM todos WHERE id = $1',
        [id]
    );
};


// Approve Task
export const approveTask = async (id) => {
    const result = await pool.query(
        `UPDATE todos
         SET is_approved = TRUE,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [id]
    );

    return result.rows[0];
};