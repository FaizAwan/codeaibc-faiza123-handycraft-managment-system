// Products module: list, add, edit and delete products (with category and supplier)
AdminModules.register('products', 'Products', async (el) => {
  const esc = UI.esc;
  let products = [], cats = [], sups = [];

  async function refresh() {
    [products, cats, sups] = await Promise.all([
      API.get('/api/products'), API.get('/api/categories'), API.get('/api/suppliers')
    ]);
    render();
  }

  function options(list, selected) {
    return '<option value="">-- none --</option>' + list.map((x) =>
      `<option value="${x.id}" ${String(x.id) === String(selected) ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
  }

  function render() {
    el.innerHTML = `
      <div class="toolbar">
        <input id="prodSearch" placeholder="Search products..." class="search">
        <button class="btn btn-small" id="addProd">+ Add product</button>
      </div>
      <div id="prodTable"></div>`;
    drawTable('');
    document.getElementById('prodSearch').addEventListener('input', (e) => drawTable(e.target.value));
    document.getElementById('addProd').addEventListener('click', () => openForm(null));
  }

  function drawTable(q) {
    const term = q.toLowerCase();
    const rows = products.filter((p) => p.name.toLowerCase().includes(term));
    document.getElementById('prodTable').innerHTML = UI.table([
      { label: 'Name', render: (r) => esc(r.name) },
      { label: 'Category', render: (r) => esc(r.category_name || '-') },
      { label: 'Price', render: (r) => UI.money(r.price) },
      { label: 'Stock', render: (r) => r.stock },
      { label: 'Active', render: (r) => r.is_active ? 'Yes' : 'No' },
      { label: 'Actions', render: (r) => `
        <button class="btn btn-small btn-ghost" data-edit="${r.id}">Edit</button>
        <button class="btn btn-small btn-danger" data-del="${r.id}">Delete</button>` }
    ], rows);
    document.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click',
      () => openForm(products.find((p) => p.id == b.dataset.edit))));
    document.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this product?')) return;
      await API.del('/api/products/' + b.dataset.del);
      UI.toast('Product deleted'); refresh();
    }));
  }

  function openForm(p) {
    const body = UI.openModal(p ? 'Edit product' : 'Add product', `
      <form class="form" id="prodForm">
        <input name="name" placeholder="Product name" required value="${esc(p?.name || '')}">
        <textarea name="description" rows="2" placeholder="Description">${esc(p?.description || '')}</textarea>
        <select name="category_id">${options(cats, p?.category_id)}</select>
        <select name="supplier_id">${options(sups, p?.supplier_id)}</select>
        <div class="row">
          <input name="price" type="number" step="0.01" placeholder="Price" required value="${p?.price ?? ''}">
          <input name="cost" type="number" step="0.01" placeholder="Cost" value="${p?.cost ?? ''}">
        </div>
        <div class="row">
          <input name="stock" type="number" placeholder="Stock" value="${p?.stock ?? 0}">
          <input name="reorder_level" type="number" placeholder="Reorder level" value="${p?.reorder_level ?? 5}">
        </div>
        <input name="image_url" placeholder="Image URL" value="${esc(p?.image_url || '')}">
        <label class="check"><input type="checkbox" name="is_active" ${p?.is_active === 0 ? '' : 'checked'}> Show on storefront</label>
        <button class="btn" type="submit">${p ? 'Save changes' : 'Create product'}</button>
      </form>`);
    body.querySelector('#prodForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target));
      data.is_active = e.target.is_active.checked ? 1 : 0;
      try {
        if (p) await API.put('/api/products/' + p.id, data);
        else await API.post('/api/products', data);
        UI.closeModal(); UI.toast('Product saved'); refresh();
      } catch (err) { UI.toast(err.message, true); }
    });
  }

  refresh();
});