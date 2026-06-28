import pool from '../config/db.js';


// Add a New Comment
export const addComment = async (todoId, userId, content) => {
    const result = await pool.query(
        `INSERT INTO comments (todo_id, user_id, content)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [todoId, userId, content]
    );

    return result.rows[0];
};


// Get Comments by Task ID
export const getByTodoId = async (todoId) => {
    const result = await pool.query(
        `SELECT c.id, c.content, c.created_at, u.name AS user_name
         FROM comments c
         JOIN users u ON c.user_id = u.id
         WHERE c.todo_id = $1
         ORDER BY c.created_at ASC`,
        [todoId]
    );

    return result.rows;
};