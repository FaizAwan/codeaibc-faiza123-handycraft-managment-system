// Reports module: profit summary, sales by day and top-selling products
AdminModules.register('reports', 'Reports', async (el) => {
  const esc = UI.esc;
  el.innerHTML = '<p class="muted">Loading reports...</p>';
  try {
    const [profit, sales, top] = await Promise.all([
      API.get('/api/reports/profit'),
      API.get('/api/reports/sales'),
      API.get('/api/reports/top-products')
    ]);

    el.innerHTML = `
      <div class="stat-grid">
        <div class="card stat"><span class="muted small">Revenue</span><strong>${UI.money(profit.revenue)}</strong></div>
        <div class="card stat"><span class="muted small">Expenses</span><strong>${UI.money(profit.expenses)}</strong></div>
        <div class="card stat"><span class="muted small">Net profit</span>
          <strong style="color:${profit.profit >= 0 ? 'var(--success)' : 'var(--danger)'}">${UI.money(profit.profit)}</strong></div>
      </div>
      <div class="two-col">
        <section class="card">
          <h3>Sales by day</h3>
          ${UI.table([
            { label: 'Day', render: (r) => esc(r.day) },
            { label: 'Orders', render: (r) => r.orders },
            { label: 'Revenue', render: (r) => UI.money(r.revenue) }
          ], sales, 'No sales recorded yet.')}
        </section>
        <section class="card">
          <h3>Top products</h3>
          ${UI.table([
            { label: 'Product', render: (r) => esc(r.product_name) },
            { label: 'Sold', render: (r) => r.sold },
            { label: 'Revenue', render: (r) => UI.money(r.revenue) }
          ], top, 'No product sales yet.')}
        </section>
      </div>`;
  } catch (err) {
    el.innerHTML = `<p class="muted">Could not load reports: ${esc(err.message)}</p>`;
  }
});