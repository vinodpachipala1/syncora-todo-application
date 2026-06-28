import express from 'express';
import {
    getUserWorkspaces,
    createWorkspace,
    inviteUser,
    getWorkspaceById, leaveWorkspace,
    processInvite, deleteWorkspace,
    getPendingRequests, updateWorkspaceDetails,
    handleJoinRequest, removeMember,
    getWorkspaceMembers, updateMemberRole
} from '../controllers/workspaceController.js';

import {
    authenticate,
    authorizeWorkspaceAccess
} from '../middlewares/authMiddleware.js';

const router = express.Router();


// General Workspace Routes
router.get('/', authenticate, getUserWorkspaces);
router.post('/', authenticate, createWorkspace);
router.post('/join', authenticate, processInvite);


// Workspace Routes
router.get('/:workspaceId', authenticate, authorizeWorkspaceAccess('MEMBER'), getWorkspaceById);


// Admin Routes
router.post('/:workspaceId/invite', authenticate, authorizeWorkspaceAccess('ADMIN'), inviteUser);
router.get('/:workspaceId/requests', authenticate, authorizeWorkspaceAccess('ADMIN'), getPendingRequests);
router.put('/:workspaceId/requests/:requestId', authenticate, authorizeWorkspaceAccess('ADMIN'), handleJoinRequest);


// Workspace Member Routes
router.get('/:workspaceId/members', authenticate, authorizeWorkspaceAccess('MEMBER'), getWorkspaceMembers);

router.delete('/:workspaceId/leave', authenticate, authorizeWorkspaceAccess('MEMBER'), leaveWorkspace);

router.delete('/:workspaceId', authenticate, authorizeWorkspaceAccess('ADMIN'), deleteWorkspace);
router.put('/:workspaceId', authenticate, authorizeWorkspaceAccess('ADMIN'), updateWorkspaceDetails);
router.delete('/:workspaceId/members/:memberId', authenticate, authorizeWorkspaceAccess('ADMIN'), removeMember);
router.patch('/:workspaceId/members/:memberId/role', authenticate, authorizeWorkspaceAccess('ADMIN'), updateMemberRole);

export default router;