c// Database connection and schema setup for SQLite
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const dataDir = path.join(__dirname, '..', 'database');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'hunar.db');
const db = new Database(dbPath);

// Good defaults for SQLite
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create all tables (safe to run many times)
function initSchema() {
  const schemaPath = path.join(dataDir, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(sql);
}

module.exports = { db, initSchema, dbPath };