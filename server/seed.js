// Creates the database tables and inserts demo data. Run: npm run seed
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { db, initSchema, dbPath } = require('./db');

initSchema();

// Wipe existing demo data so seeding is repeatable
db.exec(`
  DELETE FROM workshop_bookings;
  DELETE FROM workshops;
  DELETE FROM order_items;
  DELETE FROM orders;
  DELETE FROM customers;
  DELETE FROM expenses;
  DELETE FROM products;
  DELETE FROM suppliers;
  DELETE FROM categories;
  DELETE FROM messages;
  DELETE FROM admins;
`);

// Admin account: username "admin", password "admin123"
db.prepare(
  'INSERT INTO admins (username, password_hash, full_name) VALUES (?, ?, ?)'
).run('admin', bcrypt.hashSync('admin123', 10), 'Faiza Khan');

const seedSql = fs.readFileSync(path.join(__dirname, '..', 'database', 'seed.sql'), 'utf8');
db.exec(seedSql);

db.prepare(
  'INSERT INTO customers (name, phone, email, address) VALUES (?, ?, ?, ?)'
).run('Ayesha Malik', '0333-1234567', 'ayesha@example.com', 'DHA, Lahore');
db.prepare(
  'INSERT INTO expenses (title, category, amount, expense_date, notes) VALUES (?, ?, ?, ?, ?)'
).run('Beads restock', 'materials', 4500, '2025-08-01', 'Glass beads and clasps');
db.prepare(
  'INSERT INTO expenses (title, category, amount, expense_date, notes) VALUES (?, ?, ?, ?, ?)'
).run('Booth rent', 'rent', 8000, '2025-08-05', 'Weekend craft fair');

console.log('Database ready at', dbPath);
console.log('Admin login: admin / admin123');