// ============================================
// Authentication Controller
// ============================================
// DBMS Concepts:
// - SQL SELECT queries with WHERE clause (filtering)
// - Password hashing (bcrypt) for security
// - JWT token generation for session management
// ============================================

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database/connection');

// Register new user
const register = async (req, res) => {
  try {
    const { name, cnic, email, password } = req.body;

    // Validation
    if (!name || !cnic || !email || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Check if user already exists (SQL SELECT with WHERE clause)
    const [existingUser] = await db.execute(
      'SELECT id FROM users WHERE email = ? OR cnic = ?',
      [email, cnic]
    );

    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'User with this email or CNIC already exists' });
    }

    // Hash password (security: never store plain passwords)
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new user (SQL INSERT)
    const [result] = await db.execute(
      'INSERT INTO users (name, cnic, email, password, role) VALUES (?, ?, ?, ?, ?)',
      [name, cnic, email, hashedPassword, 'user']
    );

    // Generate JWT token
    const token = jwt.sign(
      { id: result.insertId, email, role: 'user' },
      process.env.JWT_SECRET || 'your_secret_key',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: result.insertId, name, email, role: 'user' }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// Login user
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Find user by email (SQL SELECT with WHERE clause)
    const [users] = await db.execute(
      'SELECT id, name, email, password, role, reward_points FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = users[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'your_secret_key',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        reward_points: user.reward_points
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};

module.exports = { register, login };

