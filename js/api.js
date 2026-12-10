// API helper: talks to the SQLite backend (server/server.js).
// If the backend is not reachable (for example on the hosted static preview),
// requests are answered by the local demo store in js/store.js.
const API = (() => {
  let online = null; // null = unknown, true/false after first request

  async function request(method, url, body) {
    if (online === false && window.Store) return window.Store.handle(method, url, body);
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined
      });
      online = true;
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Request failed');
      return data;
    } catch (err) {
      // Network failure = backend not running. Switch to demo mode.
      if (err instanceof TypeError && window.Store) {
        online = false;
        return window.Store.handle(method, url, body);
      }
      throw err;
    }
  }

  return {
    get: (url) => request('GET', url),
    post: (url, body) => request('POST', url, body),
    put: (url, body) => request('PUT', url, body),
    del: (url) => request('DELETE', url),
    isDemo: () => online === false
  };
})();