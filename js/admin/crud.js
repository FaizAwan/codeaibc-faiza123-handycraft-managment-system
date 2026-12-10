// CRUD module set: categories, customers, suppliers, expenses, workshops, bookings, messages.
// Each module is a small table with add / edit / delete. They share one generic factory.
(function () {
  // UI is loaded before this file (see admin.html), so UI.esc and UI.money are always available.
  const esc = UI.esc;

  // Generic factory for a simple resource
  // cfg: { route, title, columns:[{label,render}], fields:[{name,label,type,options?}] }
  function defineCrud(name, cfg) {
    AdminModules.register(name, cfg.title, async (el) => {
      let rows = [];

      async function refresh() {
        rows = await API.get('/api/' + cfg.route);
        render();
      }

      function render() {
        el.innerHTML = `
          <div class="toolbar">
            <input class="search" placeholder="Search ${esc(cfg.title.toLowerCase())}..." id="crudSearch-${name}">
            ${cfg.canCreate === false ? '' : `<button class="btn btn-small" id="crudAdd-${name}">+ Add</button>`}
          </div>
          <div id="crudTable-${name}"></div>`;
        drawTable('');
        document.getElementById('crudSearch-' + name).addEventListener('input', (e) => drawTable(e.target.value));
        const addBtn = document.getElementById('crudAdd-' + name);
        if (addBtn) addBtn.addEventListener('click', () => openForm(null));
      }

      function drawTable(q) {
        const term = q.toLowerCase();
        const filtered = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(term));
        const columns = [...cfg.columns];
        if (cfg.canEdit !== false || cfg.canDelete !== false) {
          columns.push({ label: 'Actions', render: (r) => `
            ${cfg.canEdit === false ? '' : `<button class="btn btn-small btn-ghost" data-edit="${r.id}">Edit</button>`}
            ${cfg.canDelete === false ? '' : `<button class="btn btn-small btn-danger" data-del="${r.id}">Delete</button>`}` });
        }
        document.getElementById('crudTable-' + name).innerHTML = UI.table(columns, filtered);

        el.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click',
          () => openForm(rows.find((r) => r.id == b.dataset.edit))));
        el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
          if (!confirm('Delete this record?')) return;
          try {
            await API.del(`/api/${cfg.route}/${b.dataset.del}`);
            UI.toast('Deleted'); refresh();
          } catch (err) { UI.toast(err.message, true); }
        }));
      }

      function fieldHtml(f, value) {
        const v = value ?? (f.default ?? '');
        if (f.type === 'textarea') {
          return `<label>${esc(f.label)}</label>
            <textarea name="${f.name}" rows="3" ${f.required ? 'required' : ''}>${esc(v)}</textarea>`;
        }
        if (f.type === 'select') {
          return `<label>${esc(f.label)}</label>
            <select name="${f.name}">${f.options.map((o) =>
              `<option value="${esc(o)}" ${String(o) === String(v) ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
        }
        return `<label>${esc(f.label)}</label>
          <input name="${f.name}" type="${f.type || 'text'}" ${f.step ? `step="${f.step}"` : ''}
            ${f.required ? 'required' : ''} value="${esc(v)}">`;
      }

      function openForm(row) {
        const body = UI.openModal((row ? 'Edit ' : 'Add ') + cfg.title.replace(/s$/, ''), `
          <form class="form" id="crudForm-${name}">
            ${cfg.fields.map((f) => fieldHtml(f, row ? row[f.name] : undefined)).join('')}
            <button class="btn" type="submit">${row ? 'Save changes' : 'Create'}</button>
          </form>`);
        body.querySelector('#crudForm-' + name).addEventListener('submit', async (e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.target));
          try {
            if (row) await API.put(`/api/${cfg.route}/${row.id}`, data);
            else await API.post(`/api/${cfg.route}`, data);
            UI.closeModal(); UI.toast('Saved'); refresh();
          } catch (err) { UI.toast(err.message, true); }
        });
      }

      refresh();
    });
  }

  defineCrud('categories', {
    title: 'Categories', route: 'categories',
    columns: [
      { label: 'Name', render: (r) => esc(r.name) },
      { label: 'Description', render: (r) => esc(r.description || '') }
    ],
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'description', label: 'Description', type: 'textarea' }
    ]
  });

  defineCrud('customers', {
    title: 'Customers', route: 'customers',
    columns: [
      { label: 'Name', render: (r) => esc(r.name) },
      { label: 'Phone', render: (r) => esc(r.phone || '-') },
      { label: 'Email', render: (r) => esc(r.email || '-') },
      { label: 'Address', render: (r) => esc(r.address || '-') }
    ],
    fields: [
      { name: 'name', label: 'Full name', required: true },
      { name: 'phone', label: 'Phone' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'address', label: 'Address', type: 'textarea' }
    ]
  });

  defineCrud('suppliers', {
    title: 'Suppliers', route: 'suppliers',
    columns: [
      { label: 'Name', render: (r) => esc(r.name) },
      { label: 'Phone', render: (r) => esc(r.phone || '-') },
      { label: 'Email', render: (r) => esc(r.email || '-') },
      { label: 'Address', render: (r) => esc(r.address || '-') }
    ],
    fields: [
      { name: 'name', label: 'Supplier name', required: true },
      { name: 'phone', label: 'Phone' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'address', label: 'Address', type: 'textarea' }
    ]
  });

  defineCrud('expenses', {
    title: 'Expenses', route: 'expenses',
    columns: [
      { label: 'Date', render: (r) => esc(r.expense_date) },
      { label: 'Title', render: (r) => esc(r.title) },
      { label: 'Category', render: (r) => esc(r.category || '-') },
      { label: 'Amount', render: (r) => UI.money(r.amount) }
    ],
    fields: [
      { name: 'title', label: 'Title', required: true },
      { name: 'category', label: 'Category', type: 'select',
        options: ['materials', 'rent', 'utilities', 'transport', 'marketing', 'general'] },
      { name: 'amount', label: 'Amount', type: 'number', step: '0.01', required: true },
      { name: 'expense_date', label: 'Date', type: 'date', required: true },
      { name: 'notes', label: 'Notes', type: 'textarea' }
    ]
  });

  defineCrud('workshops', {
    title: 'Workshops', route: 'workshops',
    columns: [
      { label: 'Title', render: (r) => esc(r.title) },
      { label: 'Instructor', render: (r) => esc(r.instructor || '-') },
      { label: 'When', render: (r) => esc(r.workshop_date) },
      { label: 'Seats', render: (r) => r.seats },
      { label: 'Fee', render: (r) => UI.money(r.fee) }
    ],
    fields: [
      { name: 'title', label: 'Title', required: true },
      { name: 'instructor', label: 'Instructor' },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'workshop_date', label: 'Date and time (YYYY-MM-DD HH:MM)', required: true },
      { name: 'duration_hours', label: 'Duration (hours)', type: 'number', step: '0.5', default: 2 },
      { name: 'seats', label: 'Seats', type: 'number', default: 10 },
      { name: 'fee', label: 'Fee', type: 'number', step: '0.01', default: 0 }
    ]
  });

  defineCrud('bookings', {
    title: 'Bookings', route: 'bookings',
    canCreate: false,
    columns: [
      { label: 'Workshop', render: (r) => esc(r.workshop_title || '-') },
      { label: 'Customer', render: (r) => esc(r.customer_name) },
      { label: 'Phone', render: (r) => esc(r.phone || '-') },
      { label: 'Email', render: (r) => esc(r.email || '-') },
      { label: 'Status', render: (r) => esc(r.status) }
    ],
    canEdit: false
  });

  defineCrud('messages', {
    title: 'Messages', route: 'messages',
    canCreate: false,
    canEdit: false,
    columns: [
      { label: 'From', render: (r) => esc(r.name) },
      { label: 'Email', render: (r) => esc(r.email || '-') },
      { label: 'Message', render: (r) => esc(r.message) },
      { label: 'Received', render: (r) => esc(r.created_at || '') }
    ]
  });
})();