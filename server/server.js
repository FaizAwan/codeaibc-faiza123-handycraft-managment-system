// Express server: serves the website and the JSON API backed by SQLite
const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const { db, initSchema } = require('./db');

initSchema();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

// Helper: wrap async/sync handlers and return JSON errors
const wrap = (fn) => (req, res) => {
  try {
    const result = fn(req, res);
    if (!res.headersSent) res.json(result);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
};

// ---------- Auth ----------
app.post('/api/login', wrap((req, res) => {
  const { username, password } = req.body;
  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
  if (!admin || !bcrypt.compareSync(password || '', admin.password_hash)) {
    res.status(401);
    return { error: 'Invalid username or password' };
  }
  return { id: admin.id, username: admin.username, full_name: admin.full_name, token: 'session-' + admin.id };
}));

// ---------- Dashboard ----------
app.get('/api/dashboard', wrap(() => {
  const count = (sql) => db.prepare(sql).get().c;
  const sum = (sql) => db.prepare(sql).get().s || 0;
  const recentOrders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 5').all();
  const lowStock = db.prepare('SELECT * FROM products WHERE stock <= reorder_level ORDER BY stock ASC').all();
  return {
    products: count('SELECT COUNT(*) c FROM products'),
    customers: count('SELECT COUNT(*) c FROM customers'),
    orders: count('SELECT COUNT(*) c FROM orders'),
    workshops: count('SELECT COUNT(*) c FROM workshops'),
    revenue: sum("SELECT SUM(total) s FROM orders WHERE status != 'cancelled'"),
    expenses: sum('SELECT SUM(amount) s FROM expenses'),
    recentOrders,
    lowStock
  };
}));

// ---------- Generic CRUD factory for simple tables ----------
function crud(route, table, fields) {
  app.get(`/api/${route}`, wrap(() => db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`).all()));
  app.get(`/api/${route}/:id`, wrap((req) => db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id)));
  app.post(`/api/${route}`, wrap((req) => {
    const values = fields.map((f) => req.body[f] ?? null);
    const info = db.prepare(
      `INSERT INTO ${table} (${fields.join(',')}) VALUES (${fields.map(() => '?').join(',')})`
    ).run(...values);
    return { id: info.lastInsertRowid };
  }));
  app.put(`/api/${route}/:id`, wrap((req) => {
    const sets = fields.map((f) => `${f} = ?`).join(', ');
    const values = fields.map((f) => req.body[f] ?? null);
    db.prepare(`UPDATE ${table} SET ${sets} WHERE id = ?`).run(...values, req.params.id);
    return { ok: true };
  }));
  app.delete(`/api/${route}/:id`, wrap((req) => {
    db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id);
    return { ok: true };
  }));
}

crud('categories', 'categories', ['name', 'description']);
crud('suppliers', 'suppliers', ['name', 'phone', 'email', 'address']);
crud('customers', 'customers', ['name', 'phone', 'email', 'address']);
crud('expenses', 'expenses', ['title', 'category', 'amount', 'expense_date', 'notes']);
crud('workshops', 'workshops', ['title', 'instructor', 'description', 'workshop_date', 'duration_hours', 'seats', 'fee']);
crud('messages', 'messages', ['name', 'email', 'message']);

// ---------- Products (with category + supplier names) ----------
app.get('/api/products', wrap(() => db.prepare(`
  SELECT p.*, c.name AS category_name, s.name AS supplier_name
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN suppliers s ON s.id = p.supplier_id
  ORDER BY p.id DESC`).all()));

app.post('/api/products', wrap((req) => {
  const b = req.body;
  const info = db.prepare(`INSERT INTO products
    (category_id, supplier_id, name, description, price, cost, stock, reorder_level, image_url, is_active)
    VALUES (?,?,?,?,?,?,?,?,?,?)`).run(
    b.category_id || null, b.supplier_id || null, b.name, b.description || '',
    b.price || 0, b.cost || 0, b.stock || 0, b.reorder_level || 5, b.image_url || '', b.is_active ? 1 : 0
  );
  return { id: info.lastInsertRowid };
}));

app.put('/api/products/:id', wrap((req) => {
  const b = req.body;
  db.prepare(`UPDATE products SET category_id=?, supplier_id=?, name=?, description=?, price=?, cost=?,
    stock=?, reorder_level=?, image_url=?, is_active=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(
    b.category_id || null, b.supplier_id || null, b.name, b.description || '',
    b.price || 0, b.cost || 0, b.stock || 0, b.reorder_level || 5, b.image_url || '',
    b.is_active ? 1 : 0, req.params.id
  );
  return { ok: true };
}));

app.delete('/api/products/:id', wrap((req) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  return { ok: true };
}));

// Stock adjustment (inventory module)
app.post('/api/products/:id/stock', wrap((req) => {
  const delta = parseInt(req.body.delta, 10) || 0;
  db.prepare('UPDATE products SET stock = MAX(0, stock + ?), updated_at=CURRENT_TIMESTAMP WHERE id = ?')
    .run(delta, req.params.id);
  return db.prepare('SELECT id, name, stock FROM products WHERE id = ?').get(req.params.id);
}));

// ---------- Orders (transactional: stock is reduced automatically) ----------
app.get('/api/orders', wrap(() => db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all()));

app.get('/api/orders/:id', wrap((req) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) throw new Error('Order not found');
  order.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(req.params.id);
  return order;
}));

app.post('/api/orders', wrap((req) => {
  const { customer_id, customer_name, items = [], payment_method, notes } = req.body;
  if (!items.length) throw new Error('Order needs at least one item');

  const create = db.transaction(() => {
    let total = 0;
    const lines = items.map((it) => {
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(it.product_id);
      if (!product) throw new Error('Product not found');
      if (product.stock < it.quantity) throw new Error(`Not enough stock for ${product.name}`);
      const subtotal = product.price * it.quantity;
      total += subtotal;
      return { product, quantity: it.quantity, subtotal };
    });

    const info = db.prepare(`INSERT INTO orders (customer_id, customer_name, total, status, payment_method, notes)
      VALUES (?,?,?,?,?,?)`).run(customer_id || null, customer_name || 'Walk-in', total, 'pending', payment_method || 'cash', notes || '');
    const orderId = info.lastInsertRowid;

    for (const l of lines) {
      db.prepare(`INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, subtotal)
        VALUES (?,?,?,?,?,?)`).run(orderId, l.product.id, l.product.name, l.quantity, l.product.price, l.subtotal);
      db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(l.quantity, l.product.id);
    }
    return { id: orderId, total };
  });
  return create();
}));

app.put('/api/orders/:id/status', wrap((req) => {
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(req.body.status, req.params.id);
  return { ok: true };
}));

app.delete('/api/orders/:id', wrap((req) => {
  db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
  return { ok: true };
}));

// ---------- Workshop bookings ----------
app.get('/api/bookings', wrap(() => db.prepare(`
  SELECT b.*, w.title AS workshop_title FROM workshop_bookings b
  JOIN workshops w ON w.id = b.workshop_id ORDER BY b.created_at DESC`).all()));

app.post('/api/bookings', wrap((req) => {
  const { workshop_id, customer_name, phone, email } = req.body;
  const w = db.prepare('SELECT * FROM workshops WHERE id = ?').get(workshop_id);
  if (!w) throw new Error('Workshop not found');
  const booked = db.prepare('SELECT COUNT(*) c FROM workshop_bookings WHERE workshop_id = ?').get(workshop_id).c;
  if (booked >= w.seats) throw new Error('This workshop is full');
  const info = db.prepare('INSERT INTO workshop_bookings (workshop_id, customer_name, phone, email) VALUES (?,?,?,?)')
    .run(workshop_id, customer_name, phone || '', email || '');
  return { id: info.lastInsertRowid };
}));

app.delete('/api/bookings/:id', wrap((req) => {
  db.prepare('DELETE FROM workshop_bookings WHERE id = ?').run(req.params.id);
  return { ok: true };
}));

// ---------- Reports ----------
app.get('/api/reports/sales', wrap(() => db.prepare(`
  SELECT substr(created_at,1,10) AS day, COUNT(*) AS orders, SUM(total) AS revenue
  FROM orders WHERE status != 'cancelled' GROUP BY day ORDER BY day DESC LIMIT 30`).all()));

app.get('/api/reports/top-products', wrap(() => db.prepare(`
  SELECT product_name, SUM(quantity) AS sold, SUM(subtotal) AS revenue
  FROM order_items GROUP BY product_name ORDER BY sold DESC LIMIT 10`).all()));

app.get('/api/reports/profit', wrap(() => {
  const row = db.prepare(`SELECT
    COALESCE((SELECT SUM(total) FROM orders WHERE status != 'cancelled'),0) AS revenue,
    COALESCE((SELECT SUM(amount) FROM expenses),0) AS expenses`).get();
  row.profit = row.revenue - row.expenses;
  return row;
}));

// Fallback to the storefront for unknown non-API routes
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Hunar by Faiza running at http://localhost:${PORT}`);
});