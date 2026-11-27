const express = require('express');
const router = express.Router({ mergeParams: true });
const {
  getMembers,
  inviteMember,
  acceptInvitation,
  updateMemberRole,
  removeMember,
  getInvitations,
  resendInvitation,
  deleteInvitation,
} = require('../controllers/memberController');
const { protect } = require('../middlewares/authMiddleware');
const { verifyWorkspaceAccess, requireRole } = require('../middlewares/workspaceMiddleware');

router.post('/invitations/accept', protect, acceptInvitation);

router.use(protect);
router.use(verifyWorkspaceAccess);

router.get('/members', getMembers);
router.post('/invitations', requireRole(['Owner']), inviteMember);
router.get('/invitations', requireRole(['Owner']), getInvitations);
router.post('/invitations/:id/resend', requireRole(['Owner']), resendInvitation);
router.delete('/invitations/:id', requireRole(['Owner']), deleteInvitation);
router.patch('/members/:userId/role', requireRole(['Owner']), updateMemberRole);
router.delete('/members/:userId', requireRole(['Owner']), removeMember);

module.exports = router;

