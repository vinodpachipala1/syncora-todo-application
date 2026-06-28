import jwt from 'jsonwebtoken';
import pool from '../config/db.js';


// Authenticate User
export const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Access denied. No token provided.' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const result = await pool.query(
            'SELECT id, name, email FROM users WHERE id = $1',
            [decoded.id]
        );

        const user = result.rows[0];
        
        if (!user) {
            return res.status(401).json({ error: 'User no longer exists.' });
        }

        req.user = user;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                error: 'Token expired. Please log in again.'
            });
        }

        return res.status(403).json({ error: 'Invalid token.' });
    }
};


// Authorize Workspace Access
export const authorizeWorkspaceAccess = (requiredRole = 'MEMBER') => {
    return async (req, res, next) => {
        try {
            const workspaceId = req.params.workspaceId || req.body.workspaceId;
            const userId = req.user.id;

            if (!workspaceId) {
                return res.status(400).json({
                    error: 'Workspace ID is required for authorization.'
                });
            }

            const result = await pool.query(
                'SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
                [workspaceId, userId]
            );

            const membership = result.rows[0];

            if (!membership) {
                return res.status(403).json({
                    error: 'Access denied. You are not a member of this workspace.'
                });
            }

            if (requiredRole === 'ADMIN' && membership.role !== 'ADMIN') {
                return res.status(403).json({
                    error: 'Admin privileges required.'
                });
            }

            req.user.workspaceRole = membership.role;
            next();
        } catch (error) {
            console.error('Workspace Auth Error:', error);
            res.status(500).json({
                error: 'Server error during workspace authorization.'
            });
        }
    };
};


// Authorize Task Access
export const authorizeTaskAccess = async (req, res, next) => {
    try {
        const taskId = req.params.id;
        const userId = req.user.id;

        const result = await pool.query(
            'SELECT owner_id, workspace_id FROM todos WHERE id = $1',
            [taskId]
        );

        const task = result.rows[0];

        if (!task) {
            return res.status(404).json({ error: 'Task not found.' });
        }

        if (task.workspace_id) {
            const memberCheck = await pool.query(
                'SELECT 1 FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
                [task.workspace_id, userId]
            );

            if (memberCheck.rowCount === 0) {
                return res.status(403).json({
                    error: 'Access denied. You are not in this workspace.'
                });
            }
        } else {
            if (task.owner_id !== userId) {
                return res.status(403).json({
                    error: 'Access forbidden. You do not own this personal task.'
                });
            }
        }

        next();
    } catch (error) {
        console.error('Task Auth Error:', error);
        res.status(500).json({
            error: 'Server error during task authorization.'
        });
    }
};