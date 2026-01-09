-- ============================================
-- Community e-Challan System Database Schema
-- ============================================
-- This file contains the database schema with proper DBMS concepts:
-- 1. Primary Keys (unique identification)
-- 2. Foreign Keys (referential integrity)
-- 3. Data Types (appropriate for each field)
-- 4. Constraints (NOT NULL, UNIQUE, etc.)
-- 5. Relationships (One-to-Many, Many-to-One)
-- ============================================

-- Drop tables if they exist (for clean setup)
-- Note: Drop in reverse order of dependencies due to foreign keys
DROP TABLE IF EXISTS rewards;
DROP TABLE IF EXISTS challans;
DROP TABLE IF EXISTS violations;
DROP TABLE IF EXISTS vehicles;
DROP TABLE IF EXISTS users;

-- ============================================
-- TABLE 1: users
-- Purpose: Store user information (both regular users and admins)
-- DBMS Concepts:
--   - Primary Key: id (auto-increment ensures uniqueness)
--   - Data Types: VARCHAR for text, INT for numbers, ENUM for restricted values
--   - Constraints: NOT NULL ensures data integrity, UNIQUE for email prevents duplicates
-- ============================================
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,                    -- Primary Key: Unique identifier for each user
    name VARCHAR(100) NOT NULL,                           -- User's full name (NOT NULL constraint)
    cnic VARCHAR(15) NOT NULL UNIQUE,                     -- CNIC number (UNIQUE constraint prevents duplicates)
    email VARCHAR(100) NOT NULL UNIQUE,                   -- Email address (UNIQUE constraint)
    password VARCHAR(255) NOT NULL,                       -- Hashed password (stored securely)
    role ENUM('user', 'admin') DEFAULT 'user',            -- ENUM: Restricts values to 'user' or 'admin'
    reward_points INT DEFAULT 0,                          -- Reward points accumulated by user
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP        -- Timestamp: Records when user was created
);

-- ============================================
-- TABLE 2: vehicles
-- Purpose: Store vehicle information
-- DBMS Concepts:
--   - Primary Key: id
--   - UNIQUE constraint on vehicle_number (each vehicle has unique registration)
-- ============================================
CREATE TABLE vehicles (
    id INT PRIMARY KEY AUTO_INCREMENT,                    -- Primary Key
    vehicle_number VARCHAR(20) NOT NULL UNIQUE,           -- Vehicle registration number (UNIQUE)
    owner_name VARCHAR(100) NOT NULL,                     -- Vehicle owner's name
    owner_cnic VARCHAR(15) NOT NULL,                      -- Vehicle owner's CNIC
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP        -- Timestamp
);

-- ============================================
-- TABLE 3: violations
-- Purpose: Store traffic violation reports submitted by users
-- DBMS Concepts:
--   - Foreign Keys: user_id references users(id), vehicle_id references vehicles(id)
--   - Referential Integrity: Ensures violation is linked to valid user and vehicle
--   - ENUM for status: Restricts status to predefined values
--   - ON DELETE CASCADE: If user is deleted, their violations are also deleted
-- ============================================
CREATE TABLE violations (
    id INT PRIMARY KEY AUTO_INCREMENT,                    -- Primary Key
    user_id INT NOT NULL,                                 -- Foreign Key: Links to users table
    vehicle_id INT NOT NULL,                              -- Foreign Key: Links to vehicles table
    violation_type VARCHAR(50) NOT NULL,                  -- Type of violation (e.g., "Speeding", "Red Light")
    image_path VARCHAR(255) NOT NULL,                     -- Path to uploaded violation image
    location VARCHAR(200) NOT NULL,                       -- Location where violation occurred
    description TEXT,                                      -- TEXT type: For longer descriptions
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',  -- ENUM: Status of report
    reported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,      -- When violation was reported
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,      -- Foreign Key with CASCADE
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE -- Foreign Key with CASCADE
);

-- ============================================
-- TABLE 4: challans
-- Purpose: Store e-challans issued for approved violations
-- DBMS Concepts:
--   - Foreign Keys: violation_id, vehicle_id
--   - Referential Integrity: Challan must be linked to valid violation and vehicle
--   - DECIMAL for fine_amount: Precise decimal values for money
--   - ENUM for status: Payment status
-- ============================================
CREATE TABLE challans (
    id INT PRIMARY KEY AUTO_INCREMENT,                    -- Primary Key
    violation_id INT NOT NULL UNIQUE,                     -- Foreign Key: One challan per violation (UNIQUE)
    vehicle_id INT NOT NULL,                              -- Foreign Key: Vehicle that received challan
    fine_amount DECIMAL(10, 2) NOT NULL,                  -- DECIMAL: Precise monetary value (10 digits, 2 decimal places)
    status ENUM('issued', 'paid', 'cancelled') DEFAULT 'issued',  -- ENUM: Payment status
    issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,        -- When challan was issued
    FOREIGN KEY (violation_id) REFERENCES violations(id) ON DELETE CASCADE,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

-- ============================================
-- TABLE 5: rewards
-- Purpose: Track reward points given to users for reporting violations
-- DBMS Concepts:
--   - Foreign Keys: user_id, challan_id
--   - Many-to-One relationship: Multiple rewards can belong to one user
--   - Many-to-One relationship: Multiple rewards can belong to one challan (if needed)
--   - Composite relationship: Links user rewards to specific challans
-- ============================================
CREATE TABLE rewards (
    id INT PRIMARY KEY AUTO_INCREMENT,                    -- Primary Key
    user_id INT NOT NULL,                                 -- Foreign Key: User who earned reward
    challan_id INT NOT NULL,                              -- Foreign Key: Challan for which reward was given
    points INT NOT NULL DEFAULT 10,                       -- Points awarded (default 10)
    awarded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,       -- When reward was awarded
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (challan_id) REFERENCES challans(id) ON DELETE CASCADE
);

-- ============================================
-- INDEXES (Performance Optimization)
-- DBMS Concept: Indexes improve query performance
-- ============================================
CREATE INDEX idx_user_email ON users(email);              -- Index on email for faster login queries
CREATE INDEX idx_violation_status ON violations(status);  -- Index on status for faster filtering
CREATE INDEX idx_challan_status ON challans(status);     -- Index on status for faster filtering
CREATE INDEX idx_vehicle_number ON vehicles(vehicle_number); -- Index on vehicle_number for faster lookups

-- ============================================
-- SAMPLE DATA (INSERT Queries)
-- Purpose: Populate database with test data
-- DBMS Concepts:
--   - INSERT statement: Adds new rows to tables
--   - Order matters: Insert into parent tables first (users, vehicles) before child tables
-- ============================================

-- Insert sample users
-- Note: Passwords are hashed (in real app, use bcrypt. Here: 'password123' hashed)
INSERT INTO users (name, cnic, email, password, role, reward_points) VALUES
('John Doe', '12345-1234567-1', 'john@example.com', '$2b$10$rQ8K8K8K8K8K8K8K8K8K8O8K8K8K8K8K8K8K8K8K8K8K8K8K8K8K', 'user', 50),
('Jane Smith', '12345-1234567-2', 'jane@example.com', '$2b$10$rQ8K8K8K8K8K8K8K8K8K8O8K8K8K8K8K8K8K8K8K8K8K8K8K8K8K8K8K8K', 'user', 20),
('Admin User', '12345-1234567-3', 'admin@example.com', '$2b$10$rQ8K8K8K8K8K8K8K8K8K8O8K8K8K8K8K8K8K8K8K8K8K8K8K8K8K8K8K8K', 'admin', 0);

-- Insert sample vehicles
INSERT INTO vehicles (vehicle_number, owner_name, owner_cnic) VALUES
('ABC-123', 'Ahmed Khan', '11111-1111111-1'),
('XYZ-789', 'Fatima Ali', '22222-2222222-2'),
('DEF-456', 'Hassan Raza', '33333-3333333-3');

-- Insert sample violations (pending and approved)
INSERT INTO violations (user_id, vehicle_id, violation_type, image_path, location, description, status) VALUES
(1, 1, 'Speeding', 'uploads/violation1.jpg', 'Main Street, Karachi', 'Vehicle was speeding at 80 km/h in 50 km/h zone', 'approved'),
(1, 2, 'Red Light Violation', 'uploads/violation2.jpg', 'Traffic Signal, Lahore', 'Vehicle crossed red light', 'pending'),
(2, 3, 'Wrong Parking', 'uploads/violation3.jpg', 'Mall Road, Islamabad', 'Vehicle parked in no-parking zone', 'approved');

-- Insert sample challans (for approved violations)
INSERT INTO challans (violation_id, vehicle_id, fine_amount, status) VALUES
(1, 1, 5000.00, 'issued'),
(3, 3, 2000.00, 'issued');

-- Insert sample rewards (for users who reported violations that led to challans)
INSERT INTO rewards (user_id, challan_id, points) VALUES
(1, 1, 10),
(2, 2, 10);

-- ============================================
-- USEFUL QUERIES FOR TESTING
-- ============================================

-- View all users with their reward points
-- SELECT id, name, email, role, reward_points FROM users;

-- View all violations with user and vehicle details (JOIN operation)
-- SELECT v.id, u.name as reporter, ve.vehicle_number, v.violation_type, v.status 
-- FROM violations v
-- JOIN users u ON v.user_id = u.id
-- JOIN vehicles ve ON v.vehicle_id = ve.id;

-- View challans with violation and vehicle details
-- SELECT c.id, c.fine_amount, c.status, v.violation_type, ve.vehicle_number
-- FROM challans c
-- JOIN violations v ON c.violation_id = v.id
-- JOIN vehicles ve ON c.vehicle_id = ve.id;

-- View user rewards with challan details
-- SELECT r.id, u.name, r.points, c.fine_amount, c.status
-- FROM rewards r
-- JOIN users u ON r.user_id = u.id
-- JOIN challans c ON r.challan_id = c.id;

