// Admin entry point: login, sidebar routing and logout
document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  const session = () => JSON.parse(localStorage.getItem('hunar_admin') || 'null');

  // Module registry: each module file in js/admin/ registers a render function
  const modules = {};
  window.AdminModules = {
    register(name, title, render) { modules[name] = { title, render }; }
  };

  function showLogin() {
    $('loginView').classList.remove('hidden');
    $('appView').classList.add('hidden');
  }

  function showApp() {
    const s = session();
    $('loginView').classList.add('hidden');
    $('appView').classList.remove('hidden');
    $('whoami').textContent = 'Signed in as ' + (s ? s.full_name : '');
    route();
  }

  function route() {
    const name = (location.hash || '#dashboard').slice(1);
    const mod = modules[name] || modules.dashboard;
    const key = modules[name] ? name : 'dashboard';
    document.querySelectorAll('#sideNav a').forEach((a) => {
      a.classList.toggle('active', a.dataset.module === key);
    });
    $('moduleTitle').textContent = mod.title;
    mod.render($('moduleContent'));
  }

  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    try {
      const user = await API.post('/api/login', data);
      localStorage.setItem('hunar_admin', JSON.stringify(user));
      $('loginStatus').textContent = '';
      location.hash = '#dashboard';
      showApp();
    } catch (err) {
      $('loginStatus').textContent = err.message;
    }
  });

  $('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('hunar_admin');
    showLogin();
  });

  window.addEventListener('hashchange', () => { if (session()) route(); });

  // Load module scripts run before this file, so modules are registered now
  if (session()) showApp(); else showLogin();
});