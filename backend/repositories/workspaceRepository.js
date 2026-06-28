import crypto from 'crypto';
import pool from '../config/db.js';

// Create a New Workspace
export const create = async (name, description, ownerId) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const joinCode = crypto.randomBytes(6).toString('hex');

        const wsResult = await client.query(
            `INSERT INTO workspaces (name, description, owner_id, join_code)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [name, description, ownerId, joinCode]
        );

        const workspace = wsResult.rows[0];

        await client.query(
            `INSERT INTO workspace_members (workspace_id, user_id, role)
             VALUES ($1, $2, 'ADMIN')`,
            [workspace.id, ownerId]
        );

        await client.query('COMMIT');

        return workspace;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

// Get User Workspaces
export const findAllForUser = async (userId) => {
    const result = await pool.query(
        `SELECT w.*, wm.role
         FROM workspaces w
         JOIN workspace_members wm ON w.id = wm.workspace_id
         WHERE wm.user_id = $1
         ORDER BY w.created_at DESC`,
        [userId]
    );

    return result.rows;
};

// Create Workspace Invitation
export const createInvite = async (workspaceId, email, token) => {
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 48);

    const result = await pool.query(
        `INSERT INTO workspace_invites (workspace_id, email, token, expires_at)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [workspaceId, email, token, expiresAt]
    );

    return result.rows[0];
};

// Get Workspace by ID
export const findById = async (workspaceId, userId) => {
    const result = await pool.query(
        `SELECT w.*,
                o.name AS owner_name,
                o.email AS owner_email,
                wm.role AS current_user_role
         FROM workspaces w
         JOIN users o ON w.owner_id = o.id
         JOIN workspace_members wm ON w.id = wm.workspace_id
         WHERE w.id = $1 AND wm.user_id = $2`,
        [workspaceId, userId]
    );

    return result.rows[0];
};

// Get Invite by Token
export const getInviteByToken = async (token) => {
    const result = await pool.query(
        'SELECT * FROM workspace_invites WHERE token = $1',
        [token]
    );

    return result.rows[0];
};

// Accept Workspace Invitation
export const acceptInvite = async (inviteId, workspaceId, userId) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const check = await client.query(
            'SELECT 1 FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
            [workspaceId, userId]
        );

        if (check.rowCount === 0) {
            await client.query(
                `INSERT INTO workspace_members (workspace_id, user_id, role)
                 VALUES ($1, $2, 'MEMBER')`,
                [workspaceId, userId]
            );
        }

        await client.query(
            `UPDATE workspace_invites
             SET status = 'ACCEPTED'
             WHERE id = $1`,
            [inviteId]
        );

        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

// Get Pending Invitation
export const getPendingInvite = async (workspaceId, email) => {
    const result = await pool.query(
        `SELECT *
         FROM workspace_invites
         WHERE workspace_id = $1
           AND email = $2
           AND status = 'PENDING'
           AND expires_at > NOW()`,
        [workspaceId, email]
    );

    return result.rows[0];
};

// Check Workspace Membership
export const checkMembership = async (workspaceId, userId) => {
    const result = await pool.query(
        'SELECT 1 FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
        [workspaceId, userId]
    );

    return result.rowCount > 0;
};

// UPDATED: Remove Member AND clear their request history
export const removeMember = async (workspaceId, userId) => {
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // 1. Remove from active members
        await client.query(
            'DELETE FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
            [workspaceId, userId]
        );

        // 2. Clear out any old join requests so they can re-apply in the future if needed
        await client.query(
            'DELETE FROM workspace_requests WHERE workspace_id = $1 AND user_id = $2',
            [workspaceId, userId]
        );

        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

export const deleteWorkspace = async (workspaceId) => {
    await pool.query(
        'DELETE FROM workspaces WHERE id = $1',
        [workspaceId]
    );
};

export const updateWorkspace = async (workspaceId, name, description) => {
    const result = await pool.query(
        'UPDATE workspaces SET name = $1, description = $2 WHERE id = $3 RETURNING *',
        [name, description, workspaceId]
    );
    return result.rows[0];
};

export const updateRole = async (workspaceId, userId, role) => {
    const result = await pool.query(
        'UPDATE workspace_members SET role = $1 WHERE workspace_id = $2 AND user_id = $3 RETURNING *',
        [role, workspaceId, userId]
    );
    return result.rows[0];
};