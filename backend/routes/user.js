// ============================================
// User Routes
// ============================================

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getDashboard, reportViolation, getProfile } = require('../controllers/userController');
const upload = require('../middleware/upload');

// All routes require authentication
router.use(authenticateToken);

// GET /api/user/dashboard - Get user dashboard data
router.get('/dashboard', getDashboard);

// GET /api/user/profile - Get user profile
router.get('/profile', getProfile);

// POST /api/user/report-violation - Report a violation (with image upload)
router.post('/report-violation', upload.single('image'), reportViolation);

module.exports = router;

