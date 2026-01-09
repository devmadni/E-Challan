// ============================================
// Admin Controller
// ============================================
// DBMS Concepts:
// - SELECT with JOIN: Complex queries joining multiple tables
// - UPDATE: Modifying existing records
// - Transactions: Multiple operations that must succeed or fail together
// - Aggregate functions: SUM for calculating total points
// ============================================

const db = require('../database/connection');

// Get all violations for admin review
const getAllViolations = async (req, res) => {
  try {
    // Complex SELECT with multiple JOINs
    // This query retrieves violation data along with related user and vehicle information
    const [violations] = await db.execute(
      `SELECT v.id, v.violation_type, v.image_path, v.location, v.description, 
              v.status, v.reported_at,
              u.id as user_id, u.name as reporter_name, u.email as reporter_email,
              ve.id as vehicle_id, ve.vehicle_number, ve.owner_name, ve.owner_cnic
       FROM violations v
       JOIN users u ON v.user_id = u.id
       JOIN vehicles ve ON v.vehicle_id = ve.id
       ORDER BY v.reported_at DESC`
    );

    res.json(violations);
  } catch (error) {
    console.error('Get violations error:', error);
    res.status(500).json({ message: 'Error fetching violations' });
  }
};

// Approve a violation (creates challan and reward)
const approveViolation = async (req, res) => {
  try {
    const { violation_id, fine_amount } = req.body;

    if (!violation_id || !fine_amount) {
      return res.status(400).json({ message: 'Violation ID and fine amount are required' });
    }

    // Start transaction: Multiple operations that must succeed together
    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // Get violation details
      const [violations] = await connection.execute(
        'SELECT user_id, vehicle_id FROM violations WHERE id = ? AND status = ?',
        [violation_id, 'pending']
      );

      if (violations.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(404).json({ message: 'Violation not found or already processed' });
      }

      const violation = violations[0];

      // Update violation status (SQL UPDATE)
      await connection.execute(
        'UPDATE violations SET status = ? WHERE id = ?',
        ['approved', violation_id]
      );

      // Create challan (SQL INSERT)
      const [challanResult] = await connection.execute(
        `INSERT INTO challans (violation_id, vehicle_id, fine_amount, status)
         VALUES (?, ?, ?, 'issued')`,
        [violation_id, violation.vehicle_id, fine_amount]
      );

      const challanId = challanResult.insertId;

      // Add reward points to user (SQL INSERT into rewards table)
      const rewardPoints = 10; // Fixed reward points
      await connection.execute(
        'INSERT INTO rewards (user_id, challan_id, points) VALUES (?, ?, ?)',
        [violation.user_id, challanId, rewardPoints]
      );

      // Update user's total reward points (SQL UPDATE with aggregate)
      // First get current points, then add new points
      const [userData] = await connection.execute(
        'SELECT reward_points, wallet_balance FROM users WHERE id = ?',
        [violation.user_id]
      );
      const newPoints = (userData[0].reward_points || 0) + rewardPoints;

      await connection.execute(
        'UPDATE users SET reward_points = ? WHERE id = ?',
        [newPoints, violation.user_id]
      );

      // Calculate 10% commission and add to user wallet
      const commissionAmount = (parseFloat(fine_amount) * 0.10).toFixed(2);
      const newWalletBalance = (parseFloat(userData[0].wallet_balance || 0) + parseFloat(commissionAmount)).toFixed(2);

      // Update user wallet balance
      await connection.execute(
        'UPDATE users SET wallet_balance = ? WHERE id = ?',
        [newWalletBalance, violation.user_id]
      );

      // Create wallet transaction record
      await connection.execute(
        `INSERT INTO wallet_transactions (user_id, challan_id, transaction_type, amount, description, status)
         VALUES (?, ?, 'credit', ?, ?, 'completed')`,
        [
          violation.user_id,
          challanId,
          commissionAmount,
          `10% commission from challan #${challanId} (Fine: Rs. ${fine_amount})`
        ]
      );

      // Commit transaction: All operations succeeded
      await connection.commit();
      connection.release();

      res.json({
        message: 'Violation approved and challan issued successfully',
        challan_id: challanId,
        reward_points_awarded: rewardPoints,
        wallet_credit: commissionAmount
      });
    } catch (error) {
      // Rollback transaction: Something went wrong, undo all changes
      await connection.rollback();
      connection.release();
      throw error;
    }
  } catch (error) {
    console.error('Approve violation error:', error);
    res.status(500).json({ message: 'Error approving violation' });
  }
};

// Reject a violation
const rejectViolation = async (req, res) => {
  try {
    const { violation_id } = req.body;

    if (!violation_id) {
      return res.status(400).json({ message: 'Violation ID is required' });
    }

    // Update violation status (SQL UPDATE)
    const [result] = await db.execute(
      'UPDATE violations SET status = ? WHERE id = ? AND status = ?',
      ['rejected', violation_id, 'pending']
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Violation not found or already processed' });
    }

    res.json({ message: 'Violation rejected successfully' });
  } catch (error) {
    console.error('Reject violation error:', error);
    res.status(500).json({ message: 'Error rejecting violation' });
  }
};

// Get all challans
const getAllChallans = async (req, res) => {
  try {
    // SELECT with JOIN to get challan details with violation and vehicle info
    const [challans] = await db.execute(
      `SELECT c.id, c.fine_amount, c.status, c.issued_at,
              v.violation_type, v.location,
              ve.vehicle_number, ve.owner_name
       FROM challans c
       JOIN violations v ON c.violation_id = v.id
       JOIN vehicles ve ON c.vehicle_id = ve.id
       ORDER BY c.issued_at DESC`
    );

    res.json(challans);
  } catch (error) {
    console.error('Get challans error:', error);
    res.status(500).json({ message: 'Error fetching challans' });
  }
};

// Get statistics for admin dashboard
const getStatistics = async (req, res) => {
  try {
    // Aggregate queries: COUNT, SUM functions
    const [totalViolations] = await db.execute('SELECT COUNT(*) as count FROM violations');
    const [pendingViolations] = await db.execute(
      "SELECT COUNT(*) as count FROM violations WHERE status = 'pending'"
    );
    const [approvedViolations] = await db.execute(
      "SELECT COUNT(*) as count FROM violations WHERE status = 'approved'"
    );
    const [totalChallans] = await db.execute('SELECT COUNT(*) as count FROM challans');
    const [totalFines] = await db.execute('SELECT SUM(fine_amount) as total FROM challans');

    res.json({
      total_violations: totalViolations[0].count,
      pending_violations: pendingViolations[0].count,
      approved_violations: approvedViolations[0].count,
      total_challans: totalChallans[0].count,
      total_fines: totalFines[0].total || 0
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({ message: 'Error fetching statistics' });
  }
};

module.exports = {
  getAllViolations,
  approveViolation,
  rejectViolation,
  getAllChallans,
  getStatistics
};

