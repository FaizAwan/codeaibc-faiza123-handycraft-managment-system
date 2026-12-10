// Demo store: a localStorage database used when the SQLite server is not running.
// It mimics the same /api routes so every screen works on the static preview.
const Store = (() => {
  const KEY = 'hunar_demo_db';
  const now = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

  const seed = () => ({
    admins: [{ id: 1, username: 'admin', password: 'admin123', full_name: 'Faiza Khan' }],
    categories: [
      { id: 1, name: 'Handmade Jewelry', description: 'Beaded and wire jewelry' },
      { id: 2, name: 'Home Decor', description: 'Macrame, candles and wall art' },
      { id: 3, name: 'Knitting & Crochet', description: 'Cozy wearables and toys' },
      { id: 4, name: 'Resin Art', description: 'Coasters, trays and keychains' }
    ],
    suppliers: [
      { id: 1, name: 'Bead Bazaar', phone: '0300-1112233', email: 'sales@beadbazaar.pk', address: 'Saddar, Karachi' },
      { id: 2, name: 'Yarn House', phone: '0321-4445566', email: 'info@yarnhouse.pk', address: 'Liberty, Lahore' }
    ],
    products: [
      { id: 1, category_id: 1, supplier_id: 1, name: 'Boho Beaded Necklace', description: 'Handmade glass bead necklace', price: 1500, cost: 600, stock: 12, reorder_level: 5, image_url: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600', is_active: 1 },
      { id: 2, category_id: 2, supplier_id: 2, name: 'Macrame Wall Hanging', description: 'Natural cotton macrame art', price: 2800, cost: 1100, stock: 4, reorder_level: 5, image_url: 'https://images.unsplash.com/photo-1615529182904-14819c35db37?w=600', is_active: 1 },
      { id: 3, category_id: 3, supplier_id: 2, name: 'Crochet Teddy Bear', description: 'Soft amigurumi teddy', price: 1900, cost: 700, stock: 9, reorder_level: 4, image_url: 'https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=600', is_active: 1 },
      { id: 4, category_id: 4, supplier_id: 1, name: 'Resin Coaster Set', description: 'Set of 4 ocean-themed coasters', price: 2200, cost: 900, stock: 15, reorder_level: 6, image_url: 'https://images.unsplash.com/photo-1602874801006-e26d3c3d4fd9?w=600', is_active: 1 }
    ],
    customers: [
      { id: 1, name: 'Ayesha Malik', phone: '0333-1234567', email: 'ayesha@example.com', address: 'DHA, Lahore' }
    ],
    orders: [],
    order_items: [],
    expenses: [
      { id: 1, title: 'Beads restock', category: 'materials', amount: 4500, expense_date: '2025-08-01', notes: 'Glass beads and clasps' },
      { id: 2, title: 'Booth rent', category: 'rent', amount: 8000, expense_date: '2025-08-05', notes: 'Weekend craft fair' }
    ],
    workshops: [
      { id: 1, title: 'Beginner Macrame', instructor: 'Faiza Khan', description: 'Learn basic knots and make a plant hanger', workshop_date: '2025-09-12 15:00', duration_hours: 3, seats: 12, fee: 2500 },
      { id: 2, title: 'Resin Art Basics', instructor: 'Faiza Khan', description: 'Make your first resin coaster', workshop_date: '2025-09-20 14:00', duration_hours: 2.5, seats: 8, fee: 3000 }
    ],
    workshop_bookings: [],
    messages: []
  });

  function load() {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
    const db = seed();
    localStorage.setItem(KEY, JSON.stringify(db));
    return db;
  }
  function save(db) { localStorage.setItem(KEY, JSON.stringify(db)); }
  const nextId = (rows) => (rows.reduce((m, r) => Math.max(m, r.id), 0) + 1);
  const joinName = (rows, id) => (rows.find((r) => r.id === id) || {}).name || null;

  // Route table: each entry maps a URL pattern to a function(db, params, body)
  const crudTables = {
    categories: 'categories', suppliers: 'suppliers', customers: 'customers',
    expenses: 'expenses', workshops: 'workshops', messages: 'messages'
  };

  function handle(method, url, body) {
    const db = load();
    const path = url.split('?')[0].replace(/^\/api/, '');
    const parts = path.split('/').filter(Boolean);
    const [res, id, sub] = parts;

    // Auth
    if (res === 'login' && method === 'POST') {
      const a = db.admins.find((x) => x.username === body.username && x.password === body.password);
      if (!a) throw new Error('Invalid username or password');
      return { id: a.id, username: a.username, full_name: a.full_name, token: 'demo-' + a.id };
    }

    // Dashboard
    if (res === 'dashboard') {
      const sum = (arr, f) => arr.reduce((s, x) => s + (Number(f(x)) || 0), 0);
      const live = db.orders.filter((o) => o.status !== 'cancelled');
      return {
        products: db.products.length,
        customers: db.customers.length,
        orders: db.orders.length,
        workshops: db.workshops.length,
        revenue: sum(live, (o) => o.total),
        expenses: sum(db.expenses, (e) => e.amount),
        recentOrders: [...db.orders].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5),
        lowStock: db.products.filter((p) => p.stock <= p.reorder_level).sort((a, b) => a.stock - b.stock)
      };
    }

    // Generic CRUD tables
    if (crudTables[res]) {
      const table = crudTables[res];
      const rows = db[table];
      if (method === 'GET' && !id) return [...rows].sort((a, b) => b.id - a.id);
      if (method === 'GET' && id) return rows.find((r) => r.id == id);
      if (method === 'POST') {
        const row = { id: nextId(rows), ...body, created_at: now() };
        rows.push(row); save(db); return { id: row.id };
      }
      if (method === 'PUT') {
        const row = rows.find((r) => r.id == id);
        if (row) Object.assign(row, body);
        save(db); return { ok: true };
      }
      if (method === 'DELETE') {
        db[table] = rows.filter((r) => r.id != id); save(db); return { ok: true };
      }
    }

    // Products
    if (res === 'products') {
      if (method === 'GET' && !id) {
        return db.products.map((p) => ({
          ...p,
          category_name: joinName(db.categories, p.category_id),
          supplier_name: joinName(db.suppliers, p.supplier_id)
        })).sort((a, b) => b.id - a.id);
      }
      if (method === 'POST' && !id) {
        const row = { id: nextId(db.products), ...normProduct(body), created_at: now(), updated_at: now() };
        db.products.push(row); save(db); return { id: row.id };
      }
      if (method === 'PUT' && id && !sub) {
        const row = db.products.find((p) => p.id == id);
        if (row) Object.assign(row, normProduct(body), { updated_at: now() });
        save(db); return { ok: true };
      }
      if (method === 'DELETE' && id) {
        db.products = db.products.filter((p) => p.id != id); save(db); return { ok: true };
      }
      if (method === 'POST' && sub === 'stock') {
        const p = db.products.find((x) => x.id == id);
        p.stock = Math.max(0, p.stock + (parseInt(body.delta, 10) || 0));
        save(db); return { id: p.id, name: p.name, stock: p.stock };
      }
    }

    // Orders
    if (res === 'orders') {
      if (method === 'GET' && !id) return [...db.orders].sort((a, b) => b.created_at.localeCompare(a.created_at));
      if (method === 'GET' && id) {
        const order = db.orders.find((o) => o.id == id);
        if (!order) throw new Error('Order not found');
        return { ...order, items: db.order_items.filter((i) => i.order_id == id) };
      }
      if (method === 'POST' && !id) {
        if (!body.items || !body.items.length) throw new Error('Order needs at least one item');
        let total = 0;
        const lines = body.items.map((it) => {
          const p = db.products.find((x) => x.id == it.product_id);
          if (!p) throw new Error('Product not found');
          if (p.stock < it.quantity) throw new Error(`Not enough stock for ${p.name}`);
          const subtotal = p.price * it.quantity; total += subtotal;
          return { p, quantity: it.quantity, subtotal };
        });
        const oid = nextId(db.orders);
        db.orders.push({
          id: oid, customer_id: body.customer_id || null, customer_name: body.customer_name || 'Walk-in',
          total, status: 'pending', payment_method: body.payment_method || 'cash', notes: body.notes || '', created_at: now()
        });
        lines.forEach((l) => {
          db.order_items.push({ id: nextId(db.order_items), order_id: oid, product_id: l.p.id, product_name: l.p.name, quantity: l.quantity, unit_price: l.p.price, subtotal: l.subtotal });
          l.p.stock -= l.quantity;
        });
        save(db); return { id: oid, total };
      }
      if (method === 'PUT' && id && sub === 'status') {
        const o = db.orders.find((x) => x.id == id); if (o) o.status = body.status;
        save(db); return { ok: true };
      }
      if (method === 'DELETE' && id) {
        db.orders = db.orders.filter((o) => o.id != id);
        db.order_items = db.order_items.filter((i) => i.order_id != id);
        save(db); return { ok: true };
      }
    }

    // Bookings
    if (res === 'bookings') {
      if (method === 'GET') return db.workshop_bookings.map((b) => ({
        ...b, workshop_title: joinName(db.workshops, b.workshop_id)
      })).sort((a, b) => b.id - a.id);
      if (method === 'POST') {
        const w = db.workshops.find((x) => x.id == body.workshop_id);
        if (!w) throw new Error('Workshop not found');
        const booked = db.workshop_bookings.filter((b) => b.workshop_id == w.id).length;
        if (booked >= w.seats) throw new Error('This workshop is full');
        const row = { id: nextId(db.workshop_bookings), workshop_id: w.id, customer_name: body.customer_name, phone: body.phone || '', email: body.email || '', status: 'booked', created_at: now() };
        db.workshop_bookings.push(row); save(db); return { id: row.id };
      }
      if (method === 'DELETE' && id) {
        db.workshop_bookings = db.workshop_bookings.filter((b) => b.id != id); save(db); return { ok: true };
      }
    }

    // Reports
    if (res === 'reports') {
      if (sub === 'sales' || id === 'sales') {
        const map = {};
        db.orders.filter((o) => o.status !== 'cancelled').forEach((o) => {
          const day = o.created_at.slice(0, 10);
          map[day] = map[day] || { day, orders: 0, revenue: 0 };
          map[day].orders++; map[day].revenue += o.total;
        });
        return Object.values(map).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 30);
      }
      if (id === 'top-products') {
        const map = {};
        db.order_items.forEach((i) => {
          map[i.product_name] = map[i.product_name] || { product_name: i.product_name, sold: 0, revenue: 0 };
          map[i.product_name].sold += i.quantity; map[i.product_name].revenue += i.subtotal;
        });
        return Object.values(map).sort((a, b) => b.sold - a.sold).slice(0, 10);
      }
      if (id === 'profit') {
        const revenue = db.orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);
        const expenses = db.expenses.reduce((s, e) => s + e.amount, 0);
        return { revenue, expenses, profit: revenue - expenses };
      }
    }

    throw new Error('Demo mode: route not supported (' + method + ' ' + path + ')');
  }

  function normProduct(b) {
    return {
      category_id: b.category_id || null, supplier_id: b.supplier_id || null,
      name: b.name, description: b.description || '', price: Number(b.price) || 0,
      cost: Number(b.cost) || 0, stock: parseInt(b.stock, 10) || 0,
      reorder_level: parseInt(b.reorder_level, 10) || 5, image_url: b.image_url || '',
      is_active: b.is_active ? 1 : 0
    };
  }

  function reset() { localStorage.removeItem(KEY); }

  return { handle, reset };
})();