// ============================================
// Database Initialization Module
// ============================================
// This module automatically creates tables if they don't exist
// when the server starts
// ============================================

const db = require('./connection');
const bcrypt = require('bcryptjs');

// Function to check if a table exists
const tableExists = async (tableName) => {
  try {
    const [rows] = await db.execute(
      `SELECT COUNT(*) as count 
       FROM information_schema.tables 
       WHERE table_schema = DATABASE() 
       AND table_name = ?`,
      [tableName]
    );
    return rows[0].count > 0;
  } catch (error) {
    console.error(`Error checking table ${tableName}:`, error.message);
    return false;
  }
};

// Function to create all tables
const createTables = async () => {
  try {
    console.log('Initializing database tables...');

    // Check if users table exists
    const usersExists = await tableExists('users');
    const vehiclesExists = await tableExists('vehicles');
    const violationsExists = await tableExists('violations');
    const challansExists = await tableExists('challans');
    const rewardsExists = await tableExists('rewards');
    const walletTransactionsExists = await tableExists('wallet_transactions');

    // If all tables exist, skip creation but still check for missing columns
    if (usersExists && vehiclesExists && violationsExists && challansExists && rewardsExists && walletTransactionsExists) {
      console.log('All tables already exist. Checking for missing columns...');
    } else {
      console.log('Creating tables...');
    }

    // Create users table
    if (!usersExists) {
      await db.execute(`
        CREATE TABLE IF NOT EXISTS users (
          id INT PRIMARY KEY AUTO_INCREMENT,
          name VARCHAR(100) NOT NULL,
          cnic VARCHAR(15) NOT NULL UNIQUE,
          email VARCHAR(100) NOT NULL UNIQUE,
          password VARCHAR(255) NOT NULL,
          role ENUM('user', 'admin') DEFAULT 'user',
          reward_points INT DEFAULT 0,
          wallet_balance DECIMAL(10, 2) DEFAULT 0.00,
          bank_account VARCHAR(50),
          bank_name VARCHAR(100),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ users table created');
    }
    
    // Always check and add wallet columns if they don't exist (for existing tables)
    try {
      const [columns] = await db.execute(
        `SELECT COLUMN_NAME 
         FROM information_schema.COLUMNS 
         WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'users' 
         AND COLUMN_NAME = 'wallet_balance'`
      );
      
      if (columns.length === 0) {
        await db.execute(`
          ALTER TABLE users 
          ADD COLUMN wallet_balance DECIMAL(10, 2) DEFAULT 0.00
        `);
        console.log('✓ wallet_balance column added');
      }
    } catch (error) {
      console.log('Note: wallet_balance column check:', error.message);
    }
    
    // Check and add bank_account column
    try {
      const [columns] = await db.execute(
        `SELECT COLUMN_NAME 
         FROM information_schema.COLUMNS 
         WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'users' 
         AND COLUMN_NAME = 'bank_account'`
      );
      
      if (columns.length === 0) {
        await db.execute(`
          ALTER TABLE users 
          ADD COLUMN bank_account VARCHAR(50)
        `);
        console.log('✓ bank_account column added');
      }
    } catch (error) {
      console.log('Note: bank_account column check:', error.message);
    }
    
    // Check and add bank_name column
    try {
      const [columns] = await db.execute(
        `SELECT COLUMN_NAME 
         FROM information_schema.COLUMNS 
         WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'users' 
         AND COLUMN_NAME = 'bank_name'`
      );
      
      if (columns.length === 0) {
        await db.execute(`
          ALTER TABLE users 
          ADD COLUMN bank_name VARCHAR(100)
        `);
        console.log('✓ bank_name column added');
      }
    } catch (error) {
      console.log('Note: bank_name column check:', error.message);
    }

    // Create vehicles table
    if (!vehiclesExists) {
      await db.execute(`
        CREATE TABLE IF NOT EXISTS vehicles (
          id INT PRIMARY KEY AUTO_INCREMENT,
          vehicle_number VARCHAR(20) NOT NULL UNIQUE,
          owner_name VARCHAR(100) NOT NULL,
          owner_cnic VARCHAR(15) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ vehicles table created');
    }

    // Create violations table
    if (!violationsExists) {
      await db.execute(`
        CREATE TABLE IF NOT EXISTS violations (
          id INT PRIMARY KEY AUTO_INCREMENT,
          user_id INT NOT NULL,
          vehicle_id INT NOT NULL,
          violation_type VARCHAR(50) NOT NULL,
          image_path VARCHAR(255) NOT NULL,
          location VARCHAR(200) NOT NULL,
          description TEXT,
          status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
          reported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
        )
      `);
      console.log('✓ violations table created');
    }

    // Create challans table
    if (!challansExists) {
      await db.execute(`
        CREATE TABLE IF NOT EXISTS challans (
          id INT PRIMARY KEY AUTO_INCREMENT,
          violation_id INT NOT NULL UNIQUE,
          vehicle_id INT NOT NULL,
          fine_amount DECIMAL(10, 2) NOT NULL,
          status ENUM('issued', 'paid', 'cancelled') DEFAULT 'issued',
          issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (violation_id) REFERENCES violations(id) ON DELETE CASCADE,
          FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
        )
      `);
      console.log('✓ challans table created');
    }

    // Create rewards table
    if (!rewardsExists) {
      await db.execute(`
        CREATE TABLE IF NOT EXISTS rewards (
          id INT PRIMARY KEY AUTO_INCREMENT,
          user_id INT NOT NULL,
          challan_id INT NOT NULL,
          points INT NOT NULL DEFAULT 10,
          awarded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (challan_id) REFERENCES challans(id) ON DELETE CASCADE
        )
      `);
      console.log('✓ rewards table created');
    }

    // Create wallet_transactions table
    if (!walletTransactionsExists) {
      await db.execute(`
        CREATE TABLE IF NOT EXISTS wallet_transactions (
          id INT PRIMARY KEY AUTO_INCREMENT,
          user_id INT NOT NULL,
          challan_id INT,
          transaction_type ENUM('credit', 'debit') NOT NULL,
          amount DECIMAL(10, 2) NOT NULL,
          description VARCHAR(255),
          status ENUM('pending', 'completed', 'failed') DEFAULT 'completed',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (challan_id) REFERENCES challans(id) ON DELETE SET NULL
        )
      `);
      console.log('✓ wallet_transactions table created');
    }

    // Create indexes (with error handling since MySQL doesn't support IF NOT EXISTS for indexes)
    const createIndexIfNotExists = async (indexName, tableName, columnName) => {
      try {
        // Check if index exists
        const [indexes] = await db.execute(
          `SELECT COUNT(*) as count 
           FROM information_schema.statistics 
           WHERE table_schema = DATABASE() 
           AND table_name = ? 
           AND index_name = ?`,
          [tableName, indexName]
        );
        
        if (indexes[0].count === 0) {
          await db.execute(`CREATE INDEX ${indexName} ON ${tableName}(${columnName})`);
          return true;
        }
        return false;
      } catch (error) {
        // Index might already exist or other error
        return false;
      }
    };

    try {
      await createIndexIfNotExists('idx_user_email', 'users', 'email');
      await createIndexIfNotExists('idx_violation_status', 'violations', 'status');
      await createIndexIfNotExists('idx_challan_status', 'challans', 'status');
      await createIndexIfNotExists('idx_vehicle_number', 'vehicles', 'vehicle_number');
      console.log('✓ Indexes checked/created');
    } catch (error) {
      console.log('Note: Some indexes may already exist');
    }

    console.log('Database initialization completed successfully!');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};

// Function to create default admin user
const createDefaultAdmin = async () => {
  try {
    // Check if admin user already exists
    const [existingAdmin] = await db.execute(
      "SELECT id FROM users WHERE email = 'admin@echallan.com' OR role = 'admin'"
    );

    if (existingAdmin.length > 0) {
      console.log('Default admin user already exists.');
      return;
    }

    // Create default admin user
    const adminPassword = 'admin123'; // Default password
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    await db.execute(
      `INSERT INTO users (name, cnic, email, password, role) 
       VALUES (?, ?, ?, ?, ?)`,
      [
        'System Administrator',
        '00000-0000000-0',
        'admin@echallan.com',
        hashedPassword,
        'admin'
      ]
    );

    console.log('✓ Default admin user created');
    console.log('   Email: admin@echallan.com');
    console.log('   Password: admin123');
    console.log('   ⚠️  Please change the password after first login!');
  } catch (error) {
    console.error('Error creating default admin:', error.message);
    // Don't throw - admin might already exist
  }
};

// Initialize database on module load
const initialize = async () => {
  try {
    await createTables();
    await createDefaultAdmin();
  } catch (error) {
    console.error('Failed to initialize database:', error.message);
    // Don't throw - let server start even if initialization fails
    // (might be a connection issue that will resolve)
  }
};

module.exports = { initialize, createTables };

