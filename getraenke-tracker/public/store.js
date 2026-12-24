// Speicher der Server-Version: Daten über /api, Konten in der Datenbank des Servers.
{
let email = '';
async function api(method, path, body) {
  const res = await fetch('/api/' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== 'login') Accounts.gate(auth);
  if (!res.ok) throw Object.assign(new Error(t(data.error || 'Der Server antwortet nicht. Versuchen Sie es gleich noch einmal.')), { status: res.status });
  return data;
}
async function load() {
  const d = await api('GET', 'data');
  email = d.email;
  App.data({ entries: d.entries, settings: d.settings });
}
const auth = {
  async login(email, password) { await api('POST', 'login', { email, password }); await load(); },
  async register(email, password) { await api('POST', 'register', { email, password }); await load(); },
  async logout() { await api('POST', 'logout', {}); Accounts.gate(auth); },
  changePassword: (old, password) => api('POST', 'password', { old, password }),
};
window.Store = {
  async start() {
    try { await load(); }
    catch (err) { if (err.status !== 401) { const w = document.getElementById('wait'); if (w) w.textContent = t('Ihre Einträge konnten nicht geladen werden. Prüfen Sie die Verbindung und laden Sie die Seite neu.'); } }
  },
  save: e => api('PUT', 'entries/' + e.id, e),
  remove: e => api('DELETE', 'entries/' + e.id),
  importAll: async list => { for (let i = 0; i < list.length; i += 500) await api('POST', 'entries', { entries: list.slice(i, i + 500) }); },
  wipe: () => api('DELETE', 'entries'),
  saveSettings: s => api('PUT', 'settings', s),
  async download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text])); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  account: el => Accounts.panel(auth, el, email),
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && email && !document.querySelector('.gate')) load().catch(() => {}); });
}
