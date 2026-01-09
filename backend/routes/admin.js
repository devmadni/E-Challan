// ============================================
// Admin Routes
// ============================================

const express = require('express');
const router = express.Router();
const { authenticateToken, isAdmin } = require('../middleware/auth');
const {
  getAllViolations,
  approveViolation,
  rejectViolation,
  getAllChallans,
  getStatistics
} = require('../controllers/adminController');

// All routes require authentication and admin role
router.use(authenticateToken);
router.use(isAdmin);

// GET /api/admin/violations - Get all violations
router.get('/violations', getAllViolations);

// POST /api/admin/approve - Approve violation and issue challan
router.post('/approve', approveViolation);

// POST /api/admin/reject - Reject violation
router.post('/reject', rejectViolation);

// GET /api/admin/challans - Get all challans
router.get('/challans', getAllChallans);

// GET /api/admin/statistics - Get statistics
router.get('/statistics', getStatistics);

module.exports = router;

