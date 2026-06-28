import pool from '../config/db.js';


// Get User by Email
export const findUserByEmail = async (email) => {
    const normalizedEmail = email.toLowerCase().trim();

    const result = await pool.query(
        'SELECT * FROM users WHERE LOWER(email) = $1',
        [normalizedEmail]
    );

    return result.rows[0];
};


// Create a New User
export const createUser = async (name, email, password_hash) => {
    const normalizedEmail = email.toLowerCase().trim();

    const result = await pool.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [name, normalizedEmail, password_hash]
    );

    return result.rows[0];
};


// Create Guest User
export const createGuestUser = async () => {
    const result = await pool.query(
        `INSERT INTO users (name, email, password_hash, is_verified)
         VALUES ('Guest Reviewer', 'reviewer@syncora.app', 'dummy_hash', TRUE)
         RETURNING *`
    );

    return result.rows[0];
};