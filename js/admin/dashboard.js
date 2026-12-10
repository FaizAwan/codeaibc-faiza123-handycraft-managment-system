// Dashboard module: key numbers, recent orders and low-stock alerts
AdminModules.register('dashboard', 'Dashboard', async (el) => {
  el.innerHTML = '<p class="muted">Loading...</p>';
  try {
    const d = await API.get('/api/dashboard');
    const profit = d.revenue - d.expenses;
    el.innerHTML = `
      <div class="stat-grid">
        ${statCard('Revenue', UI.money(d.revenue))}
        ${statCard('Expenses', UI.money(d.expenses))}
        ${statCard('Profit', UI.money(profit))}
        ${statCard('Orders', d.orders)}
        ${statCard('Products', d.products)}
        ${statCard('Customers', d.customers)}
        ${statCard('Workshops', d.workshops)}
      </div>
      <div class="two-col">
        <section class="card">
          <h3>Recent orders</h3>
          ${UI.table([
            { label: 'Order', render: (r) => '#' + r.id },
            { label: 'Customer', render: (r) => UI.esc(r.customer_name) },
            { label: 'Total', render: (r) => UI.money(r.total) },
            { label: 'Status', render: (r) => UI.esc(r.status) }
          ], d.recentOrders, 'No orders yet.')}
        </section>
        <section class="card">
          <h3>Low stock</h3>
          ${UI.table([
            { label: 'Product', render: (r) => UI.esc(r.name) },
            { label: 'Stock', render: (r) => `<span class="badge-out">${r.stock}</span>` },
            { label: 'Reorder at', render: (r) => r.reorder_level }
          ], d.lowStock, 'All products are well stocked.')}
        </section>
      </div>`;
  } catch (err) {
    el.innerHTML = `<p class="muted">Could not load dashboard: ${UI.esc(err.message)}</p>`;
  }
});

function statCard(label, value) {
  return `<div class="card stat"><span class="muted small">${label}</span><strong>${value}</strong></div>`;
}