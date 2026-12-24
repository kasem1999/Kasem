// Speicher der Claude-Version: Anmeldung ist das Claude-Konto, Daten liegen im privaten Bereich der Person.
{
let db, base;
const wait = t => { const w = document.getElementById('wait'); if (w) w.textContent = t; };
const MAX = 1000;
window.Store = {
  async start() {
    const timer = setTimeout(() => wait('Das Laden dauert länger als üblich. Prüfen Sie die Verbindung oder öffnen Sie die Seite neu.'), 10000);
    const user = await window.claude?.use('user');
    db = await window.claude?.use('db');
    const id = db && await user?.id();
    if (!id) { clearTimeout(timer); wait('Melden Sie sich mit Ihrem Claude-Konto an, um Ihre Getränke zu speichern.'); return; }
    base = 'data/users/' + id;
    let entries, settings;
    const show = () => { if (entries && settings) { clearTimeout(timer); App.data({ entries, settings, partial: entries.length >= MAX }); } };
    const fail = err => { console.error(err); clearTimeout(timer); wait('Ihre Einträge konnten nicht geladen werden. Öffnen Sie die Seite neu.'); };
    db.collection(base).orderBy('at', 'desc').limit(MAX).onSnapshot(s => { entries = s.docs.map(d => ({ ...d.data(), id: d.id })); show(); }, fail);
    db.doc(base + '/lists/prefs/main').onSnapshot(s => { settings = s.exists ? s.data() : {}; show(); }, fail);
  },
  save: ({ id, ...e }) => db.doc(`${base}/${id}`).set(e),
  remove: id => db.doc(`${base}/${id}`).delete(),
  async wipe(list) { for (const e of list) await db.doc(`${base}/${e.id}`).delete(); },
  saveSettings: s => db.doc(base + '/lists/prefs/main').set(s),
  account(el) { el.innerHTML = '<h2>Konto</h2><p style="margin-top:8px">Sie sind über Ihr Claude-Konto angemeldet. Ihre Einträge sind nur für Sie sichtbar und auf allen Ihren Geräten gleich.</p>'; },
};
}
