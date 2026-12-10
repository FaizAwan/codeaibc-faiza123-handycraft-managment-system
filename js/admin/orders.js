// Orders / POS module: create sales (stock is reduced automatically), update status, view details
AdminModules.register('orders', 'Orders / POS', async (el) => {
  const esc = UI.esc;
  let orders = [], products = [], customers = [];
  const cart = []; // [{ product_id, name, price, quantity }]

  async function refresh() {
    [orders, products, customers] = await Promise.all([
      API.get('/api/orders'), API.get('/api/products'), API.get('/api/customers')
    ]);
    render();
  }

  function cartTotal() { return cart.reduce((s, i) => s + i.price * i.quantity, 0); }

  function render() {
    el.innerHTML = `
      <div class="two-col">
        <section class="card">
          <h3>New sale</h3>
          <div class="form">
            <select id="posProduct">
              ${products.filter((p) => p.stock > 0).map((p) =>
                `<option value="${p.id}">${esc(p.name)} (${p.stock} left) - ${UI.money(p.price)}</option>`).join('')}
            </select>
            <input id="posQty" type="number" min="1" value="1">
            <button class="btn btn-small" id="posAdd">Add to cart</button>
            <select id="posCustomer">
              <option value="">Walk-in customer</option>
              ${customers.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
            </select>
            <select id="posPay">
              <option value="cash">Cash</option><option value="card">Card</option><option value="bank">Bank transfer</option>
            </select>
          </div>
          <ul class="cart" id="cartList">
            ${cart.length ? cart.map((i, idx) => `
              <li>${esc(i.name)} x ${i.quantity} = ${UI.money(i.price * i.quantity)}
                <button class="btn btn-small btn-danger" data-rm="${idx}">x</button></li>`).join('')
              : '<li class="muted">Cart is empty</li>'}
          </ul>
          <p class="price">Total: ${UI.money(cartTotal())}</p>
          <button class="btn btn-block" id="posCheckout" ${cart.length ? '' : 'disabled'}>Complete sale</button>
        </section>

        <section class="card">
          <h3>Recent orders</h3>
          ${UI.table([
            { label: '#', render: (r) => `<a href="#" data-view="${r.id}">#${r.id}</a>` },
            { label: 'Customer', render: (r) => esc(r.customer_name) },
            { label: 'Total', render: (r) => UI.money(r.total) },
            { label: 'Status', render: (r) => `
              <select data-status="${r.id}">
                ${['pending', 'paid', 'shipped', 'cancelled'].map((s) =>
                  `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}
              </select>` }
          ], orders, 'No orders yet.')}
        </section>
      </div>`;

    document.getElementById('posAdd').addEventListener('click', addToCart);
    document.getElementById('posCheckout').addEventListener('click', checkout);
    el.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => {
      cart.splice(Number(b.dataset.rm), 1); render();
    }));
    el.querySelectorAll('[data-status]').forEach((s) => s.addEventListener('change', async () => {
      await API.put(`/api/orders/${s.dataset.status}/status`, { status: s.value });
      UI.toast('Status updated');
    }));
    el.querySelectorAll('[data-view]').forEach((a) => a.addEventListener('click', async (e) => {
      e.preventDefault();
      const o = await API.get('/api/orders/' + a.dataset.view);
      UI.openModal('Order #' + o.id, `
        <p><strong>${esc(o.customer_name)}</strong> &middot; ${esc(o.created_at)} &middot; ${esc(o.payment_method)}</p>
        ${UI.table([
          { label: 'Item', render: (r) => esc(r.product_name) },
          { label: 'Qty', render: (r) => r.quantity },
          { label: 'Subtotal', render: (r) => UI.money(r.subtotal) }
        ], o.items)}
        <p class="price">Total: ${UI.money(o.total)}</p>`);
    }));
  }

  function addToCart() {
    const id = Number(document.getElementById('posProduct').value);
    const qty = parseInt(document.getElementById('posQty').value, 10) || 1;
    const p = products.find((x) => x.id === id);
    if (!p) return UI.toast('Pick a product', true);
    const inCart = cart.find((i) => i.product_id === id);
    const alreadyQty = inCart ? inCart.quantity : 0;
    if (alreadyQty + qty > p.stock) return UI.toast('Not enough stock', true);
    if (inCart) inCart.quantity += qty;
    else cart.push({ product_id: id, name: p.name, price: p.price, quantity: qty });
    render();
  }

  async function checkout() {
    const cust = customers.find((c) => String(c.id) === document.getElementById('posCustomer').value);
    try {
      const res = await API.post('/api/orders', {
        customer_id: cust ? cust.id : null,
        customer_name: cust ? cust.name : 'Walk-in',
        payment_method: document.getElementById('posPay').value,
        items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity }))
      });
      cart.length = 0;
      UI.toast('Sale completed: order #' + res.id);
      refresh();
    } catch (err) { UI.toast(err.message, true); }
  }

  refresh();
});