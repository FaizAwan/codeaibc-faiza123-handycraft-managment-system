// Inventory module: stock levels, low-stock list and manual stock adjustments
AdminModules.register('inventory', 'Inventory', async (el) => {
  const esc = UI.esc;
  const products = await API.get('/api/products');
  const low = products.filter((p) => p.stock <= p.reorder_level);
  const totalUnits = products.reduce((s, p) => s + p.stock, 0);
  const stockValue = products.reduce((s, p) => s + p.stock * p.cost, 0);

  el.innerHTML = `
    <div class="stat-grid">
      <div class="card stat"><span class="muted small">Total units</span><strong>${totalUnits}</strong></div>
      <div class="card stat"><span class="muted small">Stock value (cost)</span><strong>${UI.money(stockValue)}</strong></div>
      <div class="card stat"><span class="muted small">Low stock items</span><strong>${low.length}</strong></div>
    </div>
    <section class="card">
      <h3>All stock</h3>
      ${UI.table([
        { label: 'Product', render: (r) => esc(r.name) },
        { label: 'Supplier', render: (r) => esc(r.supplier_name || '-') },
        { label: 'Stock', render: (r) => r.stock <= r.reorder_level
            ? `<span class="badge-out">${r.stock}</span>` : r.stock },
        { label: 'Reorder at', render: (r) => r.reorder_level },
        { label: 'Adjust', render: (r) => `
          <button class="btn btn-small btn-ghost" data-adj="${r.id}" data-d="1">+1</button>
          <button class="btn btn-small btn-ghost" data-adj="${r.id}" data-d="-1">-1</button>
          <button class="btn btn-small btn-ghost" data-adj="${r.id}" data-d="10">+10</button>` }
      ], products)}
    </section>`;

  el.querySelectorAll('[data-adj]').forEach((b) => b.addEventListener('click', async () => {
    try {
      await API.post(`/api/products/${b.dataset.adj}/stock`, { delta: Number(b.dataset.d) });
      UI.toast('Stock updated');
      AdminModules.refresh && AdminModules.refresh();
      // Re-render this module with fresh data
      const current = document.querySelector('#sideNav a.active');
      if (current) location.hash = '#inventory';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    } catch (err) { UI.toast(err.message, true); }
  }));
});