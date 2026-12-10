// Shared UI helpers used by both the storefront and the admin panel
const UI = (() => {
  const esc = (str) => String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const money = (n) => 'Rs. ' + Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 });

  function toast(msg, isError = false) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.className = 'toast'; }, 2800);
  }

  // Modal: openModal(title, htmlBody) returns the body element for wiring events
  function openModal(title, html) {
    const modal = document.getElementById('modal');
    if (!modal) return null;
    document.getElementById('modalTitle').textContent = title;
    const body = document.getElementById('modalBody');
    body.innerHTML = html;
    modal.classList.remove('hidden');
    return body;
  }
  function closeModal() {
    const modal = document.getElementById('modal');
    if (modal) modal.classList.add('hidden');
  }
  document.addEventListener('DOMContentLoaded', () => {
    const close = document.getElementById('modalClose');
    if (close) close.addEventListener('click', closeModal);
    const modal = document.getElementById('modal');
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  });

  // Simple table renderer. columns: [{ label, render(row) }]
  function table(columns, rows, emptyText = 'No records yet.') {
    if (!rows || !rows.length) return `<p class="muted">${esc(emptyText)}</p>`;
    return `<div class="table-wrap"><table class="data-table">
      <thead><tr>${columns.map((c) => `<th>${esc(c.label)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${columns.map((c) => `<td>${c.render(r)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }

  return { esc, money, toast, openModal, closeModal, table };
})();