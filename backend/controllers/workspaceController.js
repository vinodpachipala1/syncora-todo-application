import crypto from 'crypto';
import dotenv from 'dotenv';
import pool from '../config/db.js';
import * as workspaceRepository from '../repositories/workspaceRepository.js';
import { sendEmail } from '../utils/mailer.js';

dotenv.config();


// Get User Workspaces
export const getUserWorkspaces = async (req, res) => {
    try {
        const workspaces = await workspaceRepository.findAllForUser(req.user.id);
        res.status(200).json(workspaces);
    } catch (error) {
        console.error('Fetch Workspaces Error:', error);
        res.status(500).json({ error: 'Failed to fetch workspaces' });
    }
};


// Create a New Workspace
export const createWorkspace = async (req, res) => {
    try {
        const { name, description } = req.body;
        const ownerId = req.user.id;

        if (!name) return res.status(400).json({ error: 'Workspace name is required' });

        const workspace = await workspaceRepository.create(name, description, ownerId);
        res.status(201).json(workspace);
    } catch (error) {
        console.error('Create Workspace Error:', error);
        res.status(500).json({ error: 'Failed to create workspace' });
    }
};


// Get Workspace by ID
export const getWorkspaceById = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const userId = req.user.id;

        if (!workspaceId) return res.status(400).json({ error: 'Workspace ID is missing' });

        const workspace = await workspaceRepository.findById(workspaceId, userId);

        if (!workspace) {
            return res.status(404).json({ error: 'Workspace not found or access denied' });
        }

        res.status(200).json(workspace);
    } catch (error) {
        console.error('Fetch Workspace By ID Error:', error);
        res.status(500).json({ error: 'Failed to fetch workspace details' });
    }
};


// Invite Users to Workspace
export const inviteUser = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const { email } = req.body;

        if (!email) return res.status(400).json({ error: 'At least one email is required' });

        const emailArray = email.split(',')
            .map(e => e.toLowerCase().trim())
            .filter(e => e !== '');

        if (emailArray.length === 0) {
            return res.status(400).json({ error: 'No valid emails provided' });
        }

        let sentCount = 0;
        let skippedCount = 0;
        let alreadyMembers = 0;
        let lastInviteLink = null;

        await Promise.all(emailArray.map(async (targetEmail) => {
            const userCheck = await pool.query(
                'SELECT id FROM users WHERE LOWER(email) = $1',
                [targetEmail]
            );

            if (userCheck.rowCount > 0) {
                const isMember = await workspaceRepository.checkMembership(
                    workspaceId,
                    userCheck.rows[0].id
                );

                if (isMember) {
                    alreadyMembers++;
                    return;
                }
            }

            const existingInvite = await workspaceRepository.getPendingInvite(
                workspaceId,
                targetEmail
            );

            if (existingInvite) {
                skippedCount++;
                lastInviteLink = `${process.env.FRONTEND_URL}/join?token=${existingInvite.token}`;
                return;
            }

            const token = crypto.randomBytes(32).toString('hex');

            await workspaceRepository.createInvite(workspaceId, targetEmail, token);

            const inviteLink = `${process.env.FRONTEND_URL}/join?token=${token}`;
            lastInviteLink = inviteLink;

            const htmlContent = `
                <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; background-color: #0B1120; border: 1px solid #273449; border-radius: 12px;">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #F8FAFC; margin: 0; font-size: 24px;">Syncora</h1>
                        <p style="color: #00C2A8; margin-top: 5px; font-size: 14px;">Team Workspace Invitation</p>
                    </div>
                    <div style="background-color: #121A2B; padding: 24px; border-radius: 8px; border: 1px solid #273449;">
                        <p style="color: #F8FAFC; font-size: 16px;">Hello,</p>
                        <p style="color: #94A3B8; font-size: 16px;">You have been invited to collaborate on <strong>Syncora</strong>.</p>
                        <div style="text-align: center; margin: 35px 0;">
                            <a href="${inviteLink}" style="background-color: #8B5CF6; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">Accept Invitation</a>
                        </div>
                        <p style="color: #64748B; font-size: 13px;">Or copy this link: <a href="${inviteLink}" style="color: #00C2A8;">${inviteLink}</a></p>
                    </div>
                </div>
            `;

            await sendEmail(
                targetEmail,
                "You've been invited to a Syncora Workspace!",
                htmlContent
            );

            sentCount++;
        }));

        if (emailArray.length === 1) {
            if (alreadyMembers === 1) {
                return res.status(200).json({
                    message: 'User is already in this workspace.',
                    alreadyMember: true
                });
            }

            if (skippedCount === 1) {
                return res.status(200).json({
                    message: 'Invite already pending. Reminder sent.',
                    reminder: true,
                    inviteLink: lastInviteLink
                });
            }
        }

        res.status(200).json({
            message: `Processed ${emailArray.length} invites. Sent: ${sentCount}, Skipped: ${skippedCount}, Already Members: ${alreadyMembers}`
        });

    } catch (error) {
        console.error('Bulk Invite Error:', error);
        res.status(500).json({ error: 'Failed to send bulk invites' });
    }
};


// Process Workspace Invitation
export const processInvite = async (req, res) => {
    try {
        const { token } = req.body;
        const userId = req.user.id;
        const userEmail = req.user.email.toLowerCase().trim();

        if (!token) return res.status(400).json({ error: 'No invite token provided' });

        const workspaceByCode = await pool.query(
            'SELECT id, name FROM workspaces WHERE join_code = $1',
            [token]
        );

        if (workspaceByCode.rowCount > 0) {
            const workspaceId = workspaceByCode.rows[0].id;

            const isMember = await workspaceRepository.checkMembership(workspaceId, userId);

            if (isMember) {
                return res.status(200).json({
                    message: 'You are already a member!',
                    workspaceId
                });
            }

            const existingReq = await pool.query(
                'SELECT status FROM workspace_requests WHERE workspace_id = $1 AND user_id = $2',
                [workspaceId, userId]
            );

            if (existingReq.rowCount > 0) {
                if (existingReq.rows[0].status === 'PENDING') {
                    return res.status(200).json({
                        message: 'Request is pending approval.',
                        isPending: true
                    });
                }

                if (existingReq.rows[0].status === 'APPROVED') {
                    return res.status(200).json({
                        message: 'You are already approved!',
                        workspaceId
                    });
                }
            }

            await pool.query(
                `INSERT INTO workspace_requests (workspace_id, user_id) VALUES ($1, $2)
                 ON CONFLICT (workspace_id, user_id)
                 DO UPDATE SET status = 'PENDING', created_at = NOW()`,
                [workspaceId, userId]
            );

            return res.status(200).json({
                message: `Request sent to join ${workspaceByCode.rows[0].name}. Please wait for admin approval.`,
                isPending: true
            });
        }

        const invite = await workspaceRepository.getInviteByToken(token);

        if (!invite) {
            return res.status(404).json({ error: 'Invalid invite link' });
        }

        if (invite.status === 'ACCEPTED') {
            const isMember = await workspaceRepository.checkMembership(
                invite.workspace_id,
                userId
            );

            if (isMember) {
                return res.status(200).json({
                    message: 'You are already a member of this workspace!',
                    workspaceId: invite.workspace_id
                });
            }

            return res.status(400).json({
                error: 'This invite link has already been used.'
            });
        }

        if (invite.status !== 'PENDING' || new Date() > new Date(invite.expires_at)) {
            return res.status(400).json({
                error: 'Invite is expired or no longer valid.'
            });
        }

        if (invite.email.toLowerCase().trim() !== userEmail) {
            return res.status(403).json({
                error: `This invite was sent to ${invite.email}, but you are logged in as ${req.user.email}.`
            });
        }

        await workspaceRepository.acceptInvite(
            invite.id,
            invite.workspace_id,
            userId
        );

        res.status(200).json({
            message: 'Successfully joined the workspace!',
            workspaceId: invite.workspace_id
        });

    } catch (error) {
        console.error('Process Invite Error:', error);
        res.status(500).json({ error: 'Failed to process invitation' });
    }
};


// Get Pending Join Requests
export const getPendingRequests = async (req, res) => {
    try {
        const { workspaceId } = req.params;

        const result = await pool.query(
            `SELECT r.id as request_id, u.name, u.email, r.created_at
             FROM workspace_requests r
             JOIN users u ON r.user_id = u.id
             WHERE r.workspace_id = $1 AND r.status = 'PENDING'
             ORDER BY r.created_at ASC`,
            [workspaceId]
        );

        res.status(200).json(result.rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch join requests' });
    }
};


// Approve or Reject Join Request
export const handleJoinRequest = async (req, res) => {
    const client = await pool.connect();
    try {
        const { workspaceId, requestId } = req.params;
        const { action } = req.body;

        if (!['APPROVE', 'REJECT'].includes(action)) {
            return res.status(400).json({ error: 'Invalid action' });
        }

        await client.query('BEGIN');

        const requestCheck = await client.query(
            'SELECT * FROM workspace_requests WHERE id = $1 AND workspace_id = $2',
            [requestId, workspaceId]
        );

        if (requestCheck.rowCount === 0) {
            throw new Error('Request not found');
        }

        // FIXED: Properly map the action to the correct database status string
        const newStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';

        await client.query(
            'UPDATE workspace_requests SET status = $1 WHERE id = $2',
            [newStatus, requestId]
        );

        if (action === 'APPROVE') {
            await client.query(
                `INSERT INTO workspace_members (workspace_id, user_id, role)
                 VALUES ($1, $2, 'MEMBER')
                 ON CONFLICT (workspace_id, user_id) DO NOTHING`,
                [workspaceId, requestCheck.rows[0].user_id]
            );
        }

        await client.query('COMMIT');

        res.status(200).json({
            message: `Request ${newStatus.toLowerCase()} successfully.`
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Handle Request Error:', error);
        res.status(500).json({ error: 'Failed to process request' });
    } finally {
        client.release();
    }
};


// Get Workspace Members
export const getWorkspaceMembers = async (req, res) => {
    try {
        const { workspaceId } = req.params;

        const result = await pool.query(
            `SELECT u.id, u.name, u.email, wm.role
             FROM workspace_members wm
             JOIN users u ON wm.user_id = u.id
             WHERE wm.workspace_id = $1`,
            [workspaceId]
        );

        res.status(200).json(result.rows);
    } catch (error) {
        console.error('Fetch Members Error:', error);
        res.status(500).json({ error: 'Failed to fetch workspace members' });
    }
};

export const removeMember = async (req, res) => {
    try {
        const { workspaceId, memberId } = req.params;
        const requestingUserId = req.user.id;

        const workspace = await workspaceRepository.findById(workspaceId, requestingUserId);
        
        if (workspace.owner_id === memberId) {
            return res.status(400).json({ error: 'Cannot remove the workspace owner' });
        }

        await workspaceRepository.removeMember(workspaceId, memberId);
        res.status(200).json({ message: 'Member removed successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to remove member' });
    }
};

export const leaveWorkspace = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const userId = req.user.id;

        const workspace = await workspaceRepository.findById(workspaceId, userId);
        
        if (workspace.owner_id === userId) {
            return res.status(400).json({ error: 'Owner cannot leave without transferring ownership or deleting the workspace' });
        }

        await workspaceRepository.removeMember(workspaceId, userId);
        res.status(200).json({ message: 'Successfully left the workspace' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to leave workspace' });
    }
};

export const deleteWorkspace = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        await workspaceRepository.deleteWorkspace(workspaceId);
        res.status(200).json({ message: 'Workspace deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete workspace' });
    }
};

export const updateWorkspaceDetails = async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const { name, description } = req.body;

        if (!name) return res.status(400).json({ error: 'Name is required' });

        const updatedWorkspace = await workspaceRepository.updateWorkspace(workspaceId, name, description);
        res.status(200).json(updatedWorkspace);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update workspace details' });
    }
};

export const updateMemberRole = async (req, res) => {
    try {
        const { workspaceId, memberId } = req.params;
        const { role } = req.body;
        const requestingUserId = req.user.id;

        if (!['ADMIN', 'MEMBER'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role provided' });
        }

        const workspace = await workspaceRepository.findById(workspaceId, requestingUserId);
        
        if (workspace.owner_id === memberId) {
            return res.status(400).json({ error: 'Cannot modify the role of the workspace owner' });
        }

        const updatedMember = await workspaceRepository.updateRole(workspaceId, memberId, role);
        res.status(200).json(updatedMember);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update member role' });
    }
};