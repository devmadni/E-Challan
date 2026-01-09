// ============================================
// Database Connection Module
// ============================================
// DBMS Concepts:
// - Connection Pooling: Reuses database connections for better performance
// - Environment Variables: Secure configuration management
// - Error Handling: Proper connection error management
// ============================================

const mysql = require('mysql2');
require('dotenv').config();

// Create connection pool
// Pooling: Instead of creating a new connection for each query,
// we maintain a pool of connections that can be reused
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Fahad123@',
  database: process.env.DB_NAME || 'echallan_db',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10, // Maximum number of connections in pool
  queueLimit: 0
});

// Get a promise-based connection from the pool
const promisePool = pool.promise();

// Test connection (async)
(async () => {
  try {
    const connection = await promisePool.getConnection();
    console.log('Database connected successfully!');
    connection.release(); // Release connection back to pool
  } catch (err) {
    console.error('Database connection error:', err.message);
    console.log('Please make sure:');
    console.log('1. MySQL server is running');
    console.log('2. Database exists (create it using: CREATE DATABASE echallan_db;)');
    console.log('3. .env file is configured correctly');
  }
})();

// Export promise pool for use in other modules
// Also export the underlying pool for shutdown operations
module.exports = promisePool;
module.exports.pool = pool;

