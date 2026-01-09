// ============================================
// User Controller
// ============================================
// DBMS Concepts:
// - INSERT: Adding new records (violations)
// - SELECT with JOIN: Retrieving related data from multiple tables
// - Foreign Key relationships: Linking violations to users and vehicles
// - Transactions: Ensuring data consistency
// ============================================

const db = require('../database/connection');

// Get user dashboard data
const getDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user's violations with status (SQL SELECT with WHERE and JOIN)
    const [violations] = await db.execute(
      `SELECT v.id, v.violation_type, v.image_path, v.location, v.description, 
              v.status, v.reported_at, ve.vehicle_number
       FROM violations v
       JOIN vehicles ve ON v.vehicle_id = ve.id
       WHERE v.user_id = ?
       ORDER BY v.reported_at DESC`,
      [userId]
    );

    // Get user's reward points
    const [userData] = await db.execute(
      'SELECT reward_points FROM users WHERE id = ?',
      [userId]
    );

    res.json({
      violations,
      reward_points: userData[0].reward_points || 0
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Error fetching dashboard data' });
  }
};

// Report a violation
const reportViolation = async (req, res) => {
  try {
    const userId = req.user.id;
    const { vehicle_number, violation_type, location, description } = req.body;

    // Validation
    if (!vehicle_number || !violation_type || !location || !req.file) {
      return res.status(400).json({ message: 'All fields including image are required' });
    }

    // Check if vehicle exists, if not create it
    let [vehicles] = await db.execute(
      'SELECT id FROM vehicles WHERE vehicle_number = ?',
      [vehicle_number]
    );

    let vehicleId;
    if (vehicles.length === 0) {
      // Vehicle doesn't exist, create new one
      // Note: In real app, you'd get owner details from user input
      const [vehicleResult] = await db.execute(
        'INSERT INTO vehicles (vehicle_number, owner_name, owner_cnic) VALUES (?, ?, ?)',
        [vehicle_number, 'Unknown', '00000-0000000-0']
      );
      vehicleId = vehicleResult.insertId;
    } else {
      vehicleId = vehicles[0].id;
    }

    // Store relative path for image (uploads/filename.jpg)
    // Normalize path separators and extract relative path
    const normalizedPath = req.file.path.replace(/\\/g, '/');
    const uploadsIndex = normalizedPath.indexOf('uploads/');
    const imagePath = uploadsIndex !== -1 
      ? normalizedPath.substring(uploadsIndex) 
      : `uploads/${req.file.filename}`;
    
    // Insert violation report (SQL INSERT)
    const [result] = await db.execute(
      `INSERT INTO violations (user_id, vehicle_id, violation_type, image_path, location, description, status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [userId, vehicleId, violation_type, imagePath, location, description || '']
    );

    res.status(201).json({
      message: 'Violation reported successfully',
      violation_id: result.insertId
    });
  } catch (error) {
    console.error('Report violation error:', error);
    res.status(500).json({ message: 'Error reporting violation' });
  }
};

// Get user profile
const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user data (SQL SELECT)
    const [users] = await db.execute(
      'SELECT id, name, cnic, email, role, reward_points, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(users[0]);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Error fetching profile' });
  }
};

module.exports = { getDashboard, reportViolation, getProfile };

