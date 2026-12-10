// Storefront logic: product grid, category filter, workshops, contact form
document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  const { esc, money, toast } = UI;

  $('year').textContent = new Date().getFullYear();

  // Mobile menu toggle
  $('menuToggle').addEventListener('click', () => $('mainNav').classList.toggle('open'));
  document.querySelectorAll('#mainNav a').forEach((a) => {
    a.addEventListener('click', () => $('mainNav').classList.remove('open'));
  });

  let products = [];

  // Category data with picsum.photos images (no backend needed)
  const categories = [
    { name: 'Handmade Jewelry', seed: 'jewelry', count: 12 },
    { name: 'Embroidery', seed: 'embroidery', count: 8 },
    { name: 'Crochet', seed: 'crochet', count: 15 },
    { name: 'Handmade Clothing', seed: 'clothing', count: 10 },
    { name: 'Traditional Crafts', seed: 'crafts', count: 20 },
    { name: 'Home Decor', seed: 'home-decor', count: 14 },
    { name: 'Handmade Bags', seed: 'bags', count: 9 },
    { name: 'Handmade Gifts', seed: 'gifts', count: 11 },
    { name: 'Pottery', seed: 'pottery', count: 7 },
    { name: 'Painting', seed: 'painting', count: 6 }
  ];

  function renderCategories() {
    $('categoryGrid').innerHTML = categories.map((c) => `
      <article class="category-card">
        <img class="category-img" src="https://picsum.photos/seed/${c.seed}/600/400" alt="${esc(c.name)}"
             onerror="this.src='https://picsum.photos/seed/${c.seed}-fallback/600/400'; this.onerror=null;">
        <div class="category-body">
          <h3 class="category-name">${esc(c.name)}</h3>
          <p class="category-count">${c.count} items</p>
        </div>
      </article>
    `).join('');
  }

  async function loadProducts() {
    try {
      products = (await API.get('/api/products')).filter((p) => p.is_active);
      const cats = await API.get('/api/categories');
      $('categoryFilter').innerHTML = '<option value="">All categories</option>' +
        cats.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
      renderProducts();
    } catch (err) {
      $('productGrid').innerHTML = `<p class="muted">Could not load products: ${esc(err.message)}</p>`;
    }
  }

  function renderProducts() {
    const catId = $('categoryFilter').value;
    const list = catId ? products.filter((p) => String(p.category_id) === catId) : products;
    if (!list.length) {
      $('productGrid').innerHTML = '<p class="muted">No products in this category yet.</p>';
      return;
    }
    $('productGrid').innerHTML = list.map((p) => `
      <article class="card product-card">
        <img class="product-img" src="${esc(p.image_url || '')}" alt="${esc(p.name)}"
             onerror="this.src='https://picsum.photos/seed/${esc(p.name)}/300/200'; this.onerror=null;">
        <span class="tag">${esc(p.category_name || 'Craft')}</span>
        <h3>${esc(p.name)}</h3>
        <p class="muted small">${esc(p.description || '')}</p>
        <p class="price">${money(p.price)}</p>
        ${p.stock > 0
          ? `<span class="small muted">${p.stock} in stock</span>`
          : '<span class="badge-out">Sold out</span>'}
        <a class="btn btn-small" href="#contact">Enquire</a>
      </article>`).join('');
  }

  async function loadWorkshops() {
    try {
      const ws = await API.get('/api/workshops');
      if (!ws.length) { $('workshopList').innerHTML = '<p class="muted">No workshops scheduled.</p>'; return; }
      $('workshopList').innerHTML = ws.map((w) => `
        <article class="card">
          <h3>${esc(w.title)}</h3>
          <p class="muted small">Instructor: ${esc(w.instructor || '-')} &middot; ${esc(w.workshop_date)}</p>
          <p>${esc(w.description || '')}</p>
          <p class="price">${money(w.fee)}</p>
          <p class="small muted">${w.seats} seats &middot; ${w.duration_hours} hours</p>
        </article>`).join('');
    } catch (err) {
      $('workshopList').innerHTML = `<p class="muted">Could not load workshops.</p>`;
    }
  }

  $('categoryFilter').addEventListener('change', renderProducts);

  $('contactForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    try {
      await API.post('/api/messages', data);
      $('contactStatus').textContent = 'Thank you! We will get back to you soon.';
      form.reset();
      toast('Message sent');
    } catch (err) {
      $('contactStatus').textContent = err.message;
      toast(err.message, true);
    }
  });

  renderCategories();
  loadProducts();
  loadWorkshops();
});