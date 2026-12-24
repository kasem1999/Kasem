// Speicher der Firebase-Version: Konten über Firebase Authentication, Daten in Firestore.
// users/{uid}/data/m2026-12 enthält die Einträge eines Monats { ID: {drink, ml, at} }, "prefs" die Einstellungen.
{
let fa, db, col, stop, months = new Set();
const wait = text => { const w = document.getElementById('wait'); if (w) w.textContent = t(w.dataset.t = text); };
const TEXT = {
  'auth/email-already-in-use': 'Für diese E-Mail gibt es schon ein Konto. Melden Sie sich an.',
  'auth/invalid-email': 'Geben Sie eine gültige E-Mail-Adresse ein.',
  'auth/weak-password': 'Dieses Passwort ist zu schwach. Wählen Sie ein längeres.',
  'auth/too-many-requests': 'Zu viele Versuche. Warten Sie einige Minuten.',
  'auth/network-request-failed': 'Keine Verbindung. Prüfen Sie das Internet und versuchen Sie es erneut.',
};
for (const c of ['invalid-credential', 'wrong-password', 'user-not-found', 'invalid-login-credentials']) TEXT['auth/' + c] = 'E-Mail oder Passwort stimmt nicht.';
const call = async job => { try { return await job; } catch (e) { console.error(e); throw new Error(t(TEXT[e.code] || 'Das hat nicht geklappt. Versuchen Sie es gleich noch einmal.')); } };
// Offline bestätigt Firestore erst später. Die Änderung liegt dann schon im Gerät und wird nachgereicht.
function soon(write) {
  let waiting = true;
  const checked = write.catch(e => {
    console.error(e);
    const text = e.code === 'permission-denied' ? t('Nicht gespeichert: Für diesen Monat sind zu viele Einträge vorhanden.') : t('Nicht gespeichert. Prüfen Sie die Verbindung und versuchen Sie es erneut.');
    if (!waiting) App.toast(text);
    throw Object.assign(new Error(text), { text });
  });
  checked.catch(() => {});
  return Promise.race([checked, new Promise(r => setTimeout(r, 1500))]).finally(() => waiting = false);
}
const monthOf = e => 'm' + e.at.slice(0, 7);
function writeAll(by) {
  // Die Regeln prüfen höchstens 5 Einträge je Schreibvorgang und brauchen deren IDs in "touched".
  const jobs = [];
  for (const [m, fields] of Object.entries(by)) for (let ids = Object.keys(fields); ids.length; ids = ids.slice(5)) {
    const touched = ids.slice(0, 5);
    jobs.push(col.doc(m).set({ ...Object.fromEntries(touched.map(id => [id, fields[id]])), touched }, { merge: true }));
  }
  return soon(Promise.all(jobs));
}
const gone = () => firebase.firestore.FieldValue.delete();
async function confirmPassword(password) {
  const u = fa.currentUser;
  try { await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, password)); }
  catch (e) { if (TEXT[e.code] === TEXT['auth/wrong-password']) throw new Error(t('Das Passwort stimmt nicht.')); return call(Promise.reject(e)); }
  return u;
}
const auth = {
  note: 'Ihre E-Mail-Adresse und Ihre Einträge werden bei Google Firebase gespeichert.',
  login: (email, password) => call(fa.signInWithEmailAndPassword(email, password)),
  register: (email, password) => call(fa.createUserWithEmailAndPassword(email, password)),
  reset: async email => { fa.languageCode = I18N.lang; try { await fa.sendPasswordResetEmail(email); } catch (e) { if (e.code !== 'auth/user-not-found') await call(Promise.reject(e)); } },
  logout: () => call(fa.signOut()),
  async changePassword(old, password) { const u = await confirmPassword(old); await call(u.updatePassword(password)); },
  async deleteAccount(password) {
    const u = await confirmPassword(password);
    stop?.(); stop = null;
    await call((async () => { const all = await col.get({ source: 'server' }); await Promise.all(all.docs.map(d => d.ref.delete())); await u.delete(); })());
  },
};
function open(user) {
  stop?.(); stop = null; months = new Set();
  if (!user) return Accounts.gate(auth);
  const timer = setTimeout(() => wait('Das Laden dauert länger als üblich. Prüfen Sie die Verbindung oder laden Sie die Seite neu.'), 10000);
  document.getElementById('view').innerHTML = `<p class="wait" id="wait" data-t="Ihre Einträge werden geladen …">${t('Ihre Einträge werden geladen …')}</p>`;
  col = db.collection(`users/${user.uid}/data`);
  stop = col.onSnapshot(s => {
    if (s.empty && s.metadata.fromCache) return; // noch keine Antwort, nicht "leer"
    clearTimeout(timer);
    const entries = []; let settings = {};
    months = new Set();
    s.forEach(d => {
      if (d.id === 'prefs') { settings = d.data(); return; }
      months.add(d.id);
      for (const [id, e] of Object.entries(d.data())) if (id !== 'touched') entries.push({ ...e, id });
    });
    App.data({ entries, settings });
  }, err => { console.error(err); clearTimeout(timer); wait('Ihre Einträge konnten nicht geladen werden. Prüfen Sie die Verbindung und laden Sie die Seite neu.'); App.toast(t('Die Verbindung zu Ihren Daten ist unterbrochen. Laden Sie die Seite neu.')); });
}
// build.sh schreibt Kennung und Zeitpunkt der Fassung in die Seite und in version.json.
// Weichen sie voneinander ab, läuft hier noch eine ältere Fassung.
const mine = document.querySelector('meta[name=app-version]')?.content.split(' ') || [];
async function checkVersion() {
  if (document.hidden || document.getElementById('update')) return;
  try {
    const { id } = await (await fetch('version.json', { cache: 'no-store' })).json();
    if (!id || id === mine[0]) return;
    document.body.insertAdjacentHTML('beforeend', `<div id="update" role="status"><span data-t="Neue Version verfügbar">${t('Neue Version verfügbar')}</span><button id="update-go" data-t="Aktualisieren">${t('Aktualisieren')}</button></div>`);
    document.getElementById('update-go').onclick = () => location.reload();
  } catch { /* offline: beim nächsten Mal */ }
}
document.addEventListener('visibilitychange', checkVersion);
setInterval(checkVersion, 15 * 60000);
window.Store = {
  version: () => mine[1] ? t('Version vom {date}', { date: I18N.time(new Date(mine[1]), { day: 'numeric', month: I18N.lang === 'de' ? 'numeric' : 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) }) : '',
  async start() {
    try {
      firebase.initializeApp(await (await fetch('firebase-config.json')).json());
      fa = firebase.auth(); db = firebase.firestore();
      if (['localhost', '127.0.0.1'].includes(location.hostname)) { fa.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); db.useEmulator('127.0.0.1', 8080); }
      await db.enablePersistence({ synchronizeTabs: true }).catch(e => console.warn('Kein Offline-Speicher:', e.code));
      fa.onAuthStateChanged(open);
    } catch (e) { console.error(e); wait('Die App konnte nicht starten. Prüfen Sie die Verbindung und laden Sie die Seite neu.'); }
  },
  save({ id, ...e }, before) {
    const by = { [monthOf(e)]: { [id]: e } };
    if (before && monthOf(before) !== monthOf(e)) by[monthOf(before)] = { [id]: gone() };
    return writeAll(by);
  },
  remove: e => writeAll({ [monthOf(e)]: { [e.id]: gone() } }),
  importAll(list, old) {
    const by = {}, was = new Map(old.map(e => [e.id, monthOf(e)]));
    for (const { id, ...e } of list) {
      const m = monthOf(e);
      (by[m] ||= {})[id] = e;
      if (was.has(id) && was.get(id) !== m) (by[was.get(id)] ||= {})[id] = gone();
    }
    return writeAll(by);
  },
  wipe: () => soon(Promise.all([...months].map(m => col.doc(m).delete()))),
  saveSettings: s => soon(col.doc('prefs').set(s)),
  async download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text])); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  account: el => Accounts.panel(auth, el, fa.currentUser.email),
};
}
