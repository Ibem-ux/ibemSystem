const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcrypt');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new Database(dbPath, { verbose: console.log });

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    password TEXT NOT NULL,
    role TEXT CHECK(role IN ('employee', 'hr', 'admin', 'ojt')) NOT NULL DEFAULT 'employee',
    department TEXT,
    allocated_hours INTEGER DEFAULT 0,
    completed_hours FLOAT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    aura_points INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS time_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    clock_in DATETIME DEFAULT CURRENT_TIMESTAMP,
    clock_out DATETIME,
    status TEXT NOT NULL DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    clock_in_lat FLOAT,
    clock_in_lng FLOAT,
    clock_out_lat FLOAT,
    clock_out_lng FLOAT,
    FOREIGN KEY(employee_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS daily_standups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    yesterday_summary TEXT,
    today_focus TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(employee_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS skills_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    skill_name TEXT NOT NULL,
    hours FLOAT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(employee_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS daily_vibes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    vibe TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(employee_id) REFERENCES users(id)
  );
`);

// Add aura_points column to existing table if it doesn't exist
try {
  db.exec("ALTER TABLE users ADD COLUMN aura_points INTEGER DEFAULT 0;");
  console.log("Added aura_points column to users table.");
} catch (error) {
  // Column already exists, ignore
}

// Add an initial admin user if no users exist
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
if (userCount === 0) {
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.prepare(`
    INSERT INTO users (email, full_name, password, role)
    VALUES (?, ?, ?, ?)
  `).run('admin@system.com', 'System Admin', hashedPassword, 'admin');
  console.log('Created default admin user: admin@system.com / admin123');
}

module.exports = db;
