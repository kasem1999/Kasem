// Speicher der Claude-Version: Anmeldung ist das Claude-Konto, Daten liegen im privaten Bereich der Person.
// Ein Dokument je Monat (m2026-12) mit { Eintrags-ID: {drink, ml, at} }, gelöschte Einträge stehen auf null.
// Dazu ein Dokument "prefs" mit den Einstellungen.
{
let db, base, months = new Set(), queue = Promise.resolve();
const wait = text => { const w = document.getElementById('wait'); if (w) w.textContent = t(w.dataset.t = text); };
const monthOf = e => 'm' + e.at.slice(0, 7);
const line = job => { const run = queue.then(job); queue = run.catch(() => {}); return run; }; // immer nur ein Schreibvorgang
async function merge(month, fields) {
  const ref = db.doc(`${base}/${month}`);
  if (!months.has(month) && !(await ref.get()).exists) { await ref.set(fields); months.add(month); return; }
  await ref.update(fields);
}
window.Store = {
  async start() {
    const timer = setTimeout(() => wait('Das Laden dauert länger als üblich. Prüfen Sie die Verbindung oder laden Sie die Seite neu.'), 10000);
    const user = await window.claude?.use('user');
    db = await window.claude?.use('db');
    const id = db && await user?.id();
    if (!id) { clearTimeout(timer); wait('Melden Sie sich mit Ihrem Claude-Konto an, um Ihre Getränke zu speichern.'); return; }
    base = 'data/users/' + id;
    db.collection(base).onSnapshot(s => {
      if (s.empty && s.metadata.fromCache) return; // noch keine Antwort, nicht "leer"
      clearTimeout(timer);
      const entries = []; let settings = {};
      months = new Set();
      for (const d of s.docs) {
        if (d.id === 'prefs') { settings = d.data(); continue; }
        if (!/^m\d{4}-\d\d$/.test(d.id)) continue;
        months.add(d.id);
        for (const [key, e] of Object.entries(d.data())) if (e) entries.push({ id: key, ...e });
      }
      App.data({ entries, settings });
    }, err => { console.error(err); clearTimeout(timer); wait('Ihre Einträge konnten nicht geladen werden. Prüfen Sie die Verbindung und laden Sie die Seite neu.'); App.toast(t('Die Verbindung zu Ihren Daten ist unterbrochen. Laden Sie die Seite neu.')); });
  },
  save: ({ id, ...e }, before) => line(async () => {
    await merge(monthOf(e), { [id]: e });
    if (before && monthOf(before) !== monthOf(e)) await merge(monthOf(before), { [id]: null });
  }),
  remove: e => line(() => merge(monthOf(e), { [e.id]: null })),
  importAll: (list, old) => line(async () => {
    const by = {}, was = new Map(old.map(e => [e.id, monthOf(e)]));
    for (const { id, ...e } of list) {
      const m = monthOf(e);
      (by[m] ||= {})[id] = e;
      if (was.has(id) && was.get(id) !== m) (by[was.get(id)] ||= {})[id] = null;
    }
    for (const m in by) await merge(m, by[m]);
  }),
  wipe: () => line(async () => { for (const m of [...months]) await db.doc(`${base}/${m}`).delete(); }),
  saveSettings: s => line(() => db.doc(base + '/prefs').set(s)),
  async download(filename, data) {
    const d = await window.claude.use('downloads');
    if (!d) throw new Error('downloads unavailable');
    await d.save({ filename, data });
  },
  account(el) { el.innerHTML = `<h2>${t('Konto')}</h2><p style="margin-top:8px">${t('Sie sind über Ihr Claude-Konto angemeldet. Ihre Einträge sind nur für Sie sichtbar und auf allen Ihren Geräten gleich.')}</p>`; },
};
}
