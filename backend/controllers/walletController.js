// ============================================
// Wallet Controller
// ============================================
// Handles wallet operations: view balance, transactions, withdrawals
// ============================================

const db = require('../database/connection');

// Get user wallet balance and transactions
const getWallet = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get wallet balance
    const [userData] = await db.execute(
      'SELECT wallet_balance, bank_account, bank_name FROM users WHERE id = ?',
      [userId]
    );

    // Get wallet transactions
    const [transactions] = await db.execute(
      `SELECT wt.id, wt.transaction_type, wt.amount, wt.description, wt.status, wt.created_at,
              c.id as challan_id
       FROM wallet_transactions wt
       LEFT JOIN challans c ON wt.challan_id = c.id
       WHERE wt.user_id = ?
       ORDER BY wt.created_at DESC
       LIMIT 50`,
      [userId]
    );

    res.json({
      balance: parseFloat(userData[0].wallet_balance || 0),
      bank_account: userData[0].bank_account || '',
      bank_name: userData[0].bank_name || '',
      transactions
    });
  } catch (error) {
    console.error('Get wallet error:', error);
    res.status(500).json({ message: 'Error fetching wallet data' });
  }
};

// Update bank details
const updateBankDetails = async (req, res) => {
  try {
    const userId = req.user.id;
    const { bank_account, bank_name } = req.body;

    if (!bank_account || !bank_name) {
      return res.status(400).json({ message: 'Bank account and bank name are required' });
    }

    await db.execute(
      'UPDATE users SET bank_account = ?, bank_name = ? WHERE id = ?',
      [bank_account, bank_name, userId]
    );

    res.json({ message: 'Bank details updated successfully' });
  } catch (error) {
    console.error('Update bank details error:', error);
    res.status(500).json({ message: 'Error updating bank details' });
  }
};

// Request withdrawal
const requestWithdrawal = async (req, res) => {
  try {
    const userId = req.user.id;
    const { amount } = req.body;

    if (!amount || parseFloat(amount) <= 0) {
      return res.status(400).json({ message: 'Valid withdrawal amount is required' });
    }

    const withdrawalAmount = parseFloat(amount);

    // Start transaction
    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // Get current wallet balance
      const [userData] = await connection.execute(
        'SELECT wallet_balance, bank_account, bank_name FROM users WHERE id = ?',
        [userId]
      );

      const currentBalance = parseFloat(userData[0].wallet_balance || 0);

      // Check if user has bank details
      if (!userData[0].bank_account || !userData[0].bank_name) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ 
          message: 'Please add your bank account details before requesting withdrawal' 
        });
      }

      // Check if sufficient balance
      if (withdrawalAmount > currentBalance) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ message: 'Insufficient wallet balance' });
      }

      // Minimum withdrawal amount
      if (withdrawalAmount < 100) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({ message: 'Minimum withdrawal amount is Rs. 100' });
      }

      // Update wallet balance
      const newBalance = (currentBalance - withdrawalAmount).toFixed(2);
      await connection.execute(
        'UPDATE users SET wallet_balance = ? WHERE id = ?',
        [newBalance, userId]
      );

      // Create withdrawal transaction
      await connection.execute(
        `INSERT INTO wallet_transactions (user_id, transaction_type, amount, description, status)
         VALUES (?, 'debit', ?, ?, 'pending')`,
        [
          userId,
          withdrawalAmount,
          `Withdrawal request to ${userData[0].bank_name} - ${userData[0].bank_account}`
        ]
      );

      await connection.commit();
      connection.release();

      res.json({
        message: 'Withdrawal request submitted successfully. It will be processed within 3-5 business days.',
        new_balance: newBalance
      });
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  } catch (error) {
    console.error('Request withdrawal error:', error);
    res.status(500).json({ message: 'Error processing withdrawal request' });
  }
};

module.exports = {
  getWallet,
  updateBankDetails,
  requestWithdrawal
};



