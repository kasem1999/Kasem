// Anmeldung und Kontoverwaltung, gemeinsam für die Server- und die Firebase-Version.
// auth: { login, register, logout, changePassword, note?, reset?, deleteAccount? }
{
const $ = id => document.getElementById(id);
const field = (id, label, type, complete, extra = '') => `<label for="${id}">${label}</label><input id="${id}" type="${type}" autocomplete="${complete}" required ${extra}>`;
const NEW = 'minlength="10" maxlength="200"';
const TEXT = {
  login: { title: 'Anmelden', go: 'Anmelden' },
  register: { title: 'Konto erstellen', go: 'Konto erstellen' },
  reset: { title: 'Passwort zurücksetzen', go: 'Link per E-Mail senden' },
};
function onSubmit(form, button, out, job) {
  $(form).onsubmit = async e => {
    e.preventDefault();
    $(button).disabled = true; $(out).textContent = '';
    try { await job(); } catch (err) { if ($(out)) $(out).textContent = err.message; }
    if ($(button)) $(button).disabled = false;
  };
}
window.Accounts = {
  gate(auth, mode = 'login') {
    App.signedOut();
    const mail = $('email')?.value || '', t = TEXT[mode];
    const link = (to, text) => `<button type="button" class="link" id="to-${to}">${text}</button>`;
    $('view').innerHTML = `<div class="gate">${drawGlass([{ drink: 'wasser', ml: 900 }, { drink: 'saft', ml: 300 }, { drink: 'milch', ml: 200 }], 2000, 'Ein Glas mit Getränkeschichten')}
      <form id="auth"><h2>${t.title}</h2>${field('email', 'E-Mail', 'email', 'username', 'maxlength="254"')}
      ${mode === 'reset' ? '' : field('password', mode === 'register' ? 'Passwort (mindestens 10 Zeichen)' : 'Passwort', 'password', mode === 'register' ? 'new-password' : 'current-password', mode === 'register' ? NEW : 'maxlength="200"')}
      ${mode === 'register' && auth.note ? `<p class="note">${auth.note}</p>` : ''}
      <p class="error" id="auth-error" role="alert"></p><button class="primary" id="auth-go">${t.go}</button>
      ${mode === 'login' ? link('register', 'Neues Konto erstellen') + (auth.reset ? link('reset', 'Passwort vergessen?') : '') : link('login', 'Zurück zur Anmeldung')}</form></div>`;
    $('email').value = mail;
    for (const to of ['login', 'register', 'reset']) if ($('to-' + to)) $('to-' + to).onclick = () => Accounts.gate(auth, to);
    onSubmit('auth', 'auth-go', 'auth-error', async () => {
      await auth[mode]($('email').value.trim(), $('password')?.value);
      if (mode === 'reset') { Accounts.gate(auth); App.toast('Falls es dieses Konto gibt, ist die E-Mail unterwegs. Sehen Sie auch im Spam-Ordner nach.'); }
    });
  },
  panel(auth, el, email) {
    el.innerHTML = `<h2>Konto</h2><p style="margin:8px 0 14px">Angemeldet als <b id="who"></b></p><button id="logout">Abmelden</button>
      <form id="pw" class="stackform" style="margin-top:20px"><h3>Passwort ändern</h3>${field('pw-old', 'Bisheriges Passwort', 'password', 'current-password')}
      ${field('pw-new', 'Neues Passwort (mindestens 10 Zeichen)', 'password', 'new-password', NEW)}
      <p class="error" id="pw-error" role="alert"></p><button id="pw-save">Passwort ändern</button></form>
      ${auth.deleteAccount ? `<form id="bye" class="stackform" style="margin-top:28px"><h3>Konto löschen</h3><p class="note">Löscht Ihr Konto und alle Einträge endgültig.</p>
      ${field('bye-pw', 'Passwort zur Bestätigung', 'password', 'current-password')}<p class="error" id="bye-error" role="alert"></p><button id="bye-go" class="danger">Konto endgültig löschen</button></form>` : ''}`;
    $('who').textContent = email;
    $('logout').onclick = async () => { try { await auth.logout(); } catch (e) { App.toast(e.message); } };
    onSubmit('pw', 'pw-save', 'pw-error', async () => { await auth.changePassword($('pw-old').value, $('pw-new').value); $('pw').reset(); App.toast('Passwort geändert'); });
    if (auth.deleteAccount) onSubmit('bye', 'bye-go', 'bye-error', async () => { await auth.deleteAccount($('bye-pw').value); App.toast('Ihr Konto und alle Einträge sind gelöscht.'); });
  },
};
document.head.insertAdjacentHTML('beforeend', '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="theme-color" content="#ffd84a">');
}
