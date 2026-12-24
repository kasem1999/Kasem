// Anmeldung und Kontoverwaltung, gemeinsam für die Server- und die Firebase-Version.
// auth: { login, register, logout, changePassword, note?, reset?, deleteAccount? }
{
const $ = id => document.getElementById(id);
const field = (id, label, type, complete, extra = '') => `<label for="${id}">${label}</label><input id="${id}" type="${type}" dir="ltr" autocomplete="${complete}" required ${extra}>`;
const NEW = 'minlength="10" maxlength="200"';
const titles = mode => ({ login: [t('Anmelden'), t('Anmelden')], register: [t('Konto erstellen'), t('Konto erstellen')], reset: [t('Passwort zurücksetzen'), t('Link per E-Mail senden')] })[mode];
function onSubmit(form, button, out, job) {
  $(form).onsubmit = async e => {
    e.preventDefault();
    $(button).disabled = true; $(out).textContent = '';
    try { await job(); } catch (err) { if ($(out)) $(out).textContent = err.message; }
    if ($(button)) $(button).disabled = false;
  };
}
let shown;
document.addEventListener('app-language', () => {
  if (!document.querySelector('.gate')) return;
  const typed = $('password')?.value;
  Accounts.gate(...shown);
  if (typed) $('password').value = typed;
});
window.Accounts = {
  gate(auth, mode = 'login') {
    App.signedOut();
    const mail = $('email')?.value || '', [title, go] = titles(mode);
    shown = [auth, mode];
    const link = (to, text) => `<button type="button" class="link" id="to-${to}">${text}</button>`;
    $('view').innerHTML = `<div class="gate">${drawGlass([{ drink: 'wasser', ml: 900 }, { drink: 'saft', ml: 300 }, { drink: 'milch', ml: 200 }], 2000, t('Ein Glas mit Getränkeschichten'))}
      ${I18N.picker()}
      <form id="auth"><h2>${title}</h2>${field('email', t('E-Mail'), 'email', 'username', 'maxlength="254"')}
      ${mode === 'reset' ? '' : field('password', mode === 'register' ? t('Passwort (mindestens 10 Zeichen)') : t('Passwort'), 'password', mode === 'register' ? 'new-password' : 'current-password', mode === 'register' ? NEW : 'maxlength="200"')}
      ${mode === 'register' && auth.note ? `<p class="note">${t(auth.note)}</p>` : ''}
      <p class="error" id="auth-error" role="alert"></p><button class="primary" id="auth-go">${go}</button>
      ${mode === 'login' ? link('register', t('Neues Konto erstellen')) + (auth.reset ? link('reset', t('Passwort vergessen?')) : '') : link('login', t('Zurück zur Anmeldung'))}</form></div>`;
    $('email').value = mail;
    for (const to of ['login', 'register', 'reset']) if ($('to-' + to)) $('to-' + to).onclick = () => Accounts.gate(auth, to);
    onSubmit('auth', 'auth-go', 'auth-error', async () => {
      await auth[mode]($('email').value.trim(), $('password')?.value);
      if (mode === 'reset') { Accounts.gate(auth); App.toast(t('Falls es dieses Konto gibt, ist die E-Mail unterwegs. Sehen Sie auch im Spam-Ordner nach.')); }
    });
  },
  panel(auth, el, email) {
    el.innerHTML = `<h2>${t('Konto')}</h2><p style="margin:8px 0 14px">${t('Angemeldet als')} <b id="who" dir="ltr"></b></p><button id="logout">${t('Abmelden')}</button>
      <form id="pw" class="stackform" style="margin-top:20px"><h3>${t('Passwort ändern')}</h3>${field('pw-old', t('Bisheriges Passwort'), 'password', 'current-password')}
      ${field('pw-new', t('Neues Passwort (mindestens 10 Zeichen)'), 'password', 'new-password', NEW)}
      <p class="error" id="pw-error" role="alert"></p><button id="pw-save">${t('Passwort ändern')}</button></form>
      ${auth.deleteAccount ? `<form id="bye" class="stackform" style="margin-top:28px"><h3>${t('Konto löschen')}</h3><p class="note">${t('Löscht Ihr Konto und alle Einträge endgültig.')}</p>
      ${field('bye-pw', t('Passwort zur Bestätigung'), 'password', 'current-password')}<p class="error" id="bye-error" role="alert"></p><button id="bye-go" class="danger">${t('Konto endgültig löschen')}</button></form>` : ''}`;
    $('who').textContent = email;
    $('logout').onclick = async () => { try { await auth.logout(); } catch (e) { App.toast(e.message); } };
    onSubmit('pw', 'pw-save', 'pw-error', async () => { await auth.changePassword($('pw-old').value, $('pw-new').value); $('pw').reset(); App.toast(t('Passwort geändert')); });
    if (auth.deleteAccount) onSubmit('bye', 'bye-go', 'bye-error', async () => { await auth.deleteAccount($('bye-pw').value); App.toast(t('Ihr Konto und alle Einträge sind gelöscht.')); });
  },
};
document.head.insertAdjacentHTML('beforeend', '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="theme-color" content="#ffd84a">');
}
