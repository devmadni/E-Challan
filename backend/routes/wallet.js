// ============================================
// Wallet Routes
// ============================================

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getWallet, updateBankDetails, requestWithdrawal } = require('../controllers/walletController');

// All routes require authentication
router.use(authenticateToken);

// GET /api/wallet - Get wallet balance and transactions
router.get('/', getWallet);

// PUT /api/wallet/bank-details - Update bank details
router.put('/bank-details', updateBankDetails);

// POST /api/wallet/withdraw - Request withdrawal
router.post('/withdraw', requestWithdrawal);

module.exports = router;



