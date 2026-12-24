// Speicher der Server-Version: Konto mit E-Mail und Passwort, Daten über /api.
{
const view = () => document.getElementById('view');
async function api(method, path, body) {
  const res = await fetch('/api/' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== 'login' && path !== 'password') { gate(); }
  if (!res.ok) throw Object.assign(new Error(data.error || 'Der Server antwortet nicht. Versuchen Sie es gleich noch einmal.'), { status: res.status });
  return data;
}
let email = '';
async function load() {
  const d = await api('GET', 'data');
  email = d.email;
  App.data({ entries: d.entries, settings: d.settings });
}
function gate(mode = 'login') {
  App.signedOut();
  const reg = mode === 'register';
  view().innerHTML = `<div class="gate">${drawGlass([{ drink: 'wasser', ml: 900 }, { drink: 'saft', ml: 300 }, { drink: 'milch', ml: 200 }], 2000, 'Ein Glas mit Getränkeschichten')}
    <form id="auth"><h2>${reg ? 'Konto erstellen' : 'Anmelden'}</h2>
    <label for="email">E-Mail</label><input id="email" type="email" autocomplete="username" required maxlength="254">
    <label for="password">Passwort${reg ? ' (mindestens 10 Zeichen)' : ''}</label><input id="password" type="password" autocomplete="${reg ? 'new' : 'current'}-password" required ${reg ? 'minlength="10"' : ''} maxlength="200">
    <p class="error" id="auth-error" role="alert"></p>
    <button class="primary" id="auth-go">${reg ? 'Konto erstellen' : 'Anmelden'}</button>
    <button type="button" class="link" id="auth-swap">${reg ? 'Ich habe schon ein Konto' : 'Neues Konto erstellen'}</button></form></div>`;
  document.getElementById('auth-swap').onclick = () => gate(reg ? 'login' : 'register');
  document.getElementById('auth').onsubmit = async e => {
    e.preventDefault();
    const go = document.getElementById('auth-go'), out = document.getElementById('auth-error');
    go.disabled = true; out.textContent = '';
    try { await api('POST', mode, { email: document.getElementById('email').value, password: document.getElementById('password').value }); await load(); }
    catch (err) { out.textContent = err.message; go.disabled = false; }
  };
}
window.Store = {
  async start() {
    try { await load(); }
    catch (err) { if (err.status !== 401) { const w = document.getElementById('wait'); if (w) w.textContent = 'Ihre Einträge konnten nicht geladen werden. Prüfen Sie die Verbindung und laden Sie die Seite neu.'; } }
  },
  save: e => api('PUT', 'entries/' + e.id, e),
  remove: e => api('DELETE', 'entries/' + e.id),
  importAll: async list => { for (let i = 0; i < list.length; i += 500) await api('POST', 'entries', { entries: list.slice(i, i + 500) }); },
  async download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text])); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  wipe: () => api('DELETE', 'entries'),
  saveSettings: s => api('PUT', 'settings', s),
  account(el) {
    el.innerHTML = `<h2>Konto</h2><p style="margin:8px 0 14px">Angemeldet als <b id="who"></b></p>
      <button id="logout">Abmelden</button>
      <form id="pw" class="stackform" style="margin-top:20px"><label for="pw-old">Bisheriges Passwort</label><input id="pw-old" type="password" autocomplete="current-password" required>
      <label for="pw-new">Neues Passwort (mindestens 10 Zeichen)</label><input id="pw-new" type="password" autocomplete="new-password" minlength="10" maxlength="200" required>
      <p class="error" id="pw-error" role="alert"></p><button id="pw-save">Passwort ändern</button></form>`;
    document.getElementById('who').textContent = email;
    document.getElementById('logout').onclick = async () => { try { await api('POST', 'logout', {}); gate(); } catch (e) { App.toast(e.message); } };
    document.getElementById('pw').onsubmit = async e => {
      e.preventDefault();
      const out = document.getElementById('pw-error'); out.textContent = '';
      try { await api('POST', 'password', { old: document.getElementById('pw-old').value, password: document.getElementById('pw-new').value }); e.target.reset(); App.toast('Passwort geändert'); }
      catch (err) { out.textContent = err.message; }
    };
  },
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && email && !document.querySelector('.gate')) load().catch(() => {}); });
document.head.insertAdjacentHTML('beforeend', '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="theme-color" content="#ffd84a">');
}
