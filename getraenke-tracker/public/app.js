// Oberfläche. Woher die Daten kommen, entscheidet store.js (window.Store).
{
const DRINKS = {
  wasser:    { name: 'Wasser',    ml: 250, color: '#3f9fee' },
  kaffee:    { name: 'Kaffee',    ml: 150, color: '#6b4226' },
  tee:       { name: 'Tee',       ml: 200, color: '#c47a1c' },
  saft:      { name: 'Saft',      ml: 200, color: '#ff8a1f' },
  softdrink: { name: 'Softdrink', ml: 330, color: '#d2355a' },
  milch:     { name: 'Milch',     ml: 200, color: '#fff6e3' },
};
const KEYS = Object.keys(DRINKS);
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = n => Math.round(n).toLocaleString('de-DE');
const p2 = n => String(n).padStart(2, '0');
const dayOf = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const timeOf = d => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const shift = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return dayOf(d); };
const today = () => dayOf(new Date());
const newId = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

const state = { tab: 'heute', day: today(), range: 7, entries: [], settings: { goal: 2000, amounts: {} }, ready: false, partial: false };
let editing = null, undo = null, toastTimer;

const amountOf = k => state.settings.amounts?.[k] || DRINKS[k].ml;
const ofDay = day => state.entries.filter(e => e.at.slice(0, 10) === day).sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : 1);
const total = list => list.reduce((s, e) => s + e.ml, 0);

/* ---------- drawing ---------- */
const icon = k => {
  const c = DRINKS[k].color, cup = k === 'kaffee' || k === 'tee';
  return `<svg class="ico" viewBox="0 0 34 34" aria-hidden="true" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${cup
    ? `<path d="M6 14h18v7a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7z" fill="${c}"/><path d="M24 16h2a3.500 3.500 0 0 1 0 7h-2.500M11 9c0-2 2-2 2-4M17 9c0-2 2-2 2-4"/>`
    : `<path d="M9.500 13h15l-1.400 15a2 2 0 0 1-2 2h-8.200a2 2 0 0 1-2-2z" fill="${c}" stroke="none"/><path d="M8.500 5h17l-2.300 23a2 2 0 0 1-2 2h-8.400a2 2 0 0 1-2-2z"/>`}</svg>`;
};

// Das Glas: jede Schicht ist ein Getränk, in der Reihenfolge des Tages.
function glass(list, goal, label) {
  const sum = total(list), cap = Math.max(goal * 1.12, sum * 1.04), T = 14, B = 286, H = B - T;
  const y = ml => B - ml / cap * H;
  const step = cap > 5000 ? 1000 : cap > 1200 ? 500 : 250;
  let at = 0, layers = '', ticks = '';
  for (const e of list) {
    layers += `<rect x="30" width="180" y="${y(at + e.ml).toFixed(1)}" height="${(e.ml / cap * H + .6).toFixed(1)}" fill="${DRINKS[e.drink].color}"/>`;
    at += e.ml;
  }
  for (let m = step; m < cap; m += step) if (Math.abs(m - goal) > cap * .05)
    ticks += `<path d="M34 ${y(m)}h10" stroke="var(--hero-ink)" stroke-width="2"/><text x="28" y="${y(m) + 5}" text-anchor="end">${num(m)}</text>`;
  return `<svg class="glass" viewBox="-20 0 238 300" role="img" aria-label="${esc(label)}">
    <defs><clipPath id="cup"><path d="M36 8H214L198 276a14 14 0 0 1-14 13H66a14 14 0 0 1-14-13z"/></clipPath></defs>
    <g clip-path="url(#cup)"><rect width="222" height="300" fill="#fff" opacity=".62"/>${layers}
      ${sum ? `<rect x="30" width="190" y="${(y(sum)).toFixed(1)}" height="4" fill="#fff" opacity=".6"/>` : ''}
      <path d="M176 8h20L182 289h-14z" fill="#fff" opacity=".22"/></g>
    <path d="M36 8H214L198 276a14 14 0 0 1-14 13H66a14 14 0 0 1-14-13z" fill="none" stroke="var(--hero-ink)" stroke-width="4" stroke-linejoin="round"/>
    ${ticks}<path d="M34 ${y(goal)}H212" stroke="#14263a" stroke-width="2.500" stroke-dasharray="7 5"/>
    <text x="28" y="${y(goal) + 5}" text-anchor="end" style="font-weight:700">Ziel</text></svg>`;
}
window.drawGlass = glass;

const logList = (list, empty) => list.length ? `<ul class="log">${[...list].reverse().map(e => `<li>${icon(e.drink)}
  <span class="what">${DRINKS[e.drink].name}<small>${esc(e.at.slice(11, 16))} Uhr</small></span><b>${num(e.ml)} ml</b>
  <button data-edit="${esc(e.id)}" aria-label="${DRINKS[e.drink].name} bearbeiten"><svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/></svg></button>
  <button data-del="${esc(e.id)}" aria-label="${DRINKS[e.drink].name} löschen"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button></li>`).join('')}</ul>`
  : `<p class="empty">${empty}</p>`;

function mix(list) {
  const by = KEYS.map(k => [k, total(list.filter(e => e.drink === k))]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  const max = by[0]?.[1] || 1;
  return `<ul class="mix">${by.map(([k, ml]) => `<li><span>${DRINKS[k].name}</span><span class="meter"><i style="width:${ml / max * 100}%;background:${DRINKS[k].color}"></i></span><b>${num(ml)} ml</b></li>`).join('')}</ul>`;
}

/* ---------- views ---------- */
const VIEWS = {
  heute() {
    const list = ofDay(today()), sum = total(list), goal = state.settings.goal, left = goal - sum;
    return `<div class="today"><div class="hero">${glass(list, goal, `${num(sum)} von ${num(goal)} ml getrunken`)}
      <div class="level"><strong>${num(sum)}</strong><span>von ${num(goal)} ml</span>
      <p>${left > 0 ? `Noch ${num(left)} ml bis zum Tagesziel.` : left ? `Tagesziel erreicht, ${num(-left)} ml darüber.` : 'Tagesziel erreicht.'}</p></div></div>
      <div class="pane"><h2>Schnell hinzufügen</h2>
      <div class="quick">${KEYS.map(k => `<button id="quick-${k}" data-quick="${k}">${icon(k)}${DRINKS[k].name}<small>${num(amountOf(k))} ml</small></button>`).join('')}</div>
      <section><h2>Heute getrunken</h2>${logList(list, 'Noch nichts eingetragen. Tippen Sie oben auf Ihr erstes Getränk.')}</section></div></div>`;
  },
  tag() {
    const list = ofDay(state.day), sum = total(list), goal = state.settings.goal;
    const oldest = state.partial && state.entries.reduce((m, e) => e.at < m ? e.at : m, '9').slice(0, 10);
    return `<div class="pane"><div class="daynav"><button id="day-prev" aria-label="Vorheriger Tag">‹</button>
      <input id="day-pick" type="date" aria-label="Tag wählen" value="${state.day}" max="${today()}">
      <button id="day-next" aria-label="Nächster Tag" ${state.day >= today() ? 'disabled' : ''}>›</button></div>
      <h2>${parseDay(state.day).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      <p class="sum"><strong>${num(sum)} ml</strong> <span>${Math.round(sum / goal * 100)} % von ${num(goal)} ml</span></p>
      <div class="meter">${KEYS.map(k => { const ml = total(list.filter(e => e.drink === k)); return ml ? `<i style="width:${ml / Math.max(goal, sum) * 100}%;background:${DRINKS[k].color}"></i>` : ''; }).join('')}</div>
      ${logList(list, oldest && state.day < oldest ? 'So weit zurückliegende Einträge werden hier nicht geladen.' : 'An diesem Tag ist nichts eingetragen.')}
      <button data-add="day">Getränk für diesen Tag hinzufügen</button></div>`;
  },
  statistik() {
    const n = state.range, goal = state.settings.goal, end = today();
    const days = Array.from({ length: n }, (_, i) => shift(end, i - n + 1));
    const sums = days.map(d => total(ofDay(d))), max = Math.max(goal * 1.15, ...sums) * 1.05;
    const used = sums.filter(Boolean), start = days[0];
    const list = state.entries.filter(e => e.at.slice(0, 10) >= start && e.at.slice(0, 10) <= end);
    let run = 0, d = total(ofDay(end)) >= goal ? end : shift(end, -1);
    while (total(ofDay(d)) >= goal) { run++; d = shift(d, -1); }
    return `<div class="pane"><div class="top"><h2>Ihre letzten ${n} Tage</h2>
      <div class="seg"><button id="range-7" data-range="7" aria-pressed="${n === 7}">7 Tage</button><button id="range-30" data-range="30" aria-pressed="${n === 30}">30 Tage</button></div></div>
      <div class="chart">${days.map((x, i) => `<button class="${sums[i] >= goal ? 'hit' : ''}" data-day="${x}" aria-label="${parseDay(x).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}: ${num(sums[i])} ml"><i style="height:${sums[i] / max * 100}%"></i></button>`).join('')}
        <div class="goal" style="bottom:${goal / max * 100}%"><span>Ziel ${num(goal)} ml</span></div></div>
      <div class="days" aria-hidden="true">${days.map((x, i) => `<span>${n === 7 ? parseDay(x).toLocaleDateString('de-DE', { weekday: 'short' }) : i % 7 === 1 ? parseDay(x).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' }) : ''}</span>`).join('')}</div>
      <dl class="facts"><div><dt>Schnitt an Tagen mit Einträgen</dt><dd>${used.length ? num(used.reduce((a, b) => a + b) / used.length) + ' ml' : '–'}</dd></div>
        <div><dt>Tage mit erreichtem Ziel</dt><dd>${sums.filter(s => s >= goal).length} von ${n}</dd></div>
        <div><dt>Tage in Folge am Ziel</dt><dd>${run}</dd></div></dl>
      <section><h2>Was Sie trinken</h2><div style="margin-top:14px">${list.length ? mix(list) : '<p class="empty">Sobald Sie etwas eintragen, sehen Sie hier die Verteilung.</p>'}</div></section></div>`;
  },
  mehr() {
    return `<div class="pane"><div class="goalset"><h2><label for="set-goal">Tagesziel in ml</label></h2>
      <input id="set-goal" type="number" inputmode="numeric" min="500" max="6000" step="50" value="${state.settings.goal}">
      <div class="chips">${[1500, 2000, 2500, 3000].map(g => `<button data-goal="${g}">${num(g)}</button>`).join('')}</div></div>
      <section><h2>Übliche Mengen in ml</h2><div class="opts" style="margin-top:14px">${KEYS.map(k => `<label for="set-${k}">${icon(k)}${DRINKS[k].name}<input id="set-${k}" data-amount="${k}" type="number" inputmode="numeric" min="10" max="3000" value="${amountOf(k)}"></label>`).join('')}</div></section>
      <section id="account"></section>
      <section><h2>Daten</h2><p style="margin:8px 0 14px">${state.entries.length === 1 ? '1 Eintrag' : num(state.entries.length) + ' Einträge'} gespeichert.</p>
      <button class="danger" id="wipe" ${state.entries.length ? '' : 'disabled'}>Alle Einträge löschen</button></section></div>`;
  },
};

function render() {
  if (!state.ready) return;
  const focus = document.activeElement?.id;
  if (state.tab === 'mehr' && document.activeElement?.matches('#view input')) return; // Eingabe nicht stören
  $('nav').hidden = false;
  $('view').innerHTML = VIEWS[state.tab]();
  for (const b of $('nav').querySelectorAll('[data-tab]')) b.dataset.tab === state.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  if (state.tab === 'mehr') Store.account?.($('account'));
  if (focus) $(focus)?.focus({ preventScroll: true });
  window.claude?.hot?.snapshot?.(snapshot);
}

/* ---------- changes ---------- */
function toast(text, action) {
  clearTimeout(toastTimer);
  undo = action || null;
  $('toast').firstElementChild.textContent = text;
  $('toast-undo').hidden = !action;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => $('toast').hidden = true, 6000);
}
async function commit(change, revert, save) {
  change(); render();
  try { await save(); return true; }
  catch (err) { console.error(err); revert(); render(); toast('Nicht gespeichert. Prüfen Sie die Verbindung und versuchen Sie es erneut.'); return false; }
}
const without = id => state.entries.filter(e => e.id !== id);
async function put(entry, text) {
  const before = state.entries.find(e => e.id === entry.id);
  const ok = await commit(() => state.entries = [...without(entry.id), entry],
    () => state.entries = before ? [...without(entry.id), before] : without(entry.id), () => Store.save(entry));
  if (ok && text) toast(text, () => before ? put(before) : drop(entry.id, false));
}
async function drop(id, tell = true) {
  const e = state.entries.find(x => x.id === id);
  if (!e) return;
  const ok = await commit(() => state.entries = without(id), () => state.entries = [...without(id), e], () => Store.remove(id));
  if (ok && tell) toast(`${DRINKS[e.drink].name} gelöscht`, () => put(e));
}
function setSettings(next) {
  const old = state.settings;
  return commit(() => state.settings = next, () => state.settings = old, () => Store.saveSettings(next))
    .then(ok => ok && toast('Einstellungen gespeichert'));
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(v)));

/* ---------- dialog ---------- */
$('dlg-drinks').insertAdjacentHTML('beforeend', KEYS.map(k => `<label for="drink-${k}"><input type="radio" name="drink" id="drink-${k}" value="${k}">${icon(k)}${DRINKS[k].name}</label>`).join(''));
let stamped = true; // Zeit folgt der Uhr, bis sie geändert wird
function openDialog(entry, day) {
  const now = new Date();
  editing = entry || null; stamped = !entry && !day;
  $('dlg-title').textContent = entry ? 'Eintrag bearbeiten' : 'Getränk hinzufügen';
  $('dlg-save').textContent = entry ? 'Änderungen speichern' : 'Hinzufügen';
  $('drink-' + (entry?.drink || 'wasser')).checked = true;
  $('dlg-ml').value = entry?.ml || amountOf('wasser');
  $('dlg-date').value = entry?.at.slice(0, 10) || day || dayOf(now);
  $('dlg-date').max = dayOf(now);
  $('dlg-time').value = entry?.at.slice(11, 16) || timeOf(now);
  $('dlg-error').textContent = '';
  $('dlg').showModal();
}
$('dlg-drinks').addEventListener('change', e => { if (!editing) $('dlg-ml').value = amountOf(e.target.value); });
for (const id of ['dlg-date', 'dlg-time']) $(id).addEventListener('input', () => stamped = false);
$('dlg').addEventListener('click', e => {
  if (e.target === $('dlg') || e.target.id === 'dlg-cancel') return $('dlg').close();
  const step = e.target.closest('[data-step]');
  if (step) $('dlg-ml').value = clamp((+$('dlg-ml').value || 0) + +step.dataset.step, 10, 3000);
});
$('entry-form').addEventListener('submit', e => {
  e.preventDefault();
  const now = new Date(), nowAt = `${dayOf(now)}T${timeOf(now)}`;
  const at = stamped ? nowAt : `${$('dlg-date').value}T${$('dlg-time').value.slice(0, 5)}`;
  if (at > nowAt) { $('dlg-error').textContent = 'Dieser Zeitpunkt liegt in der Zukunft. Wählen Sie eine frühere Uhrzeit.'; return; }
  const drink = document.querySelector('[name=drink]:checked').value;
  const entry = { id: editing?.id || newId(), drink, ml: clamp(+$('dlg-ml').value, 10, 3000), at };
  const text = editing ? 'Änderungen gespeichert' : `${DRINKS[drink].name} hinzugefügt`;
  $('dlg').close();
  put(entry, text);
});

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.tab) { state.tab = d.tab; if (d.tab === 'tag') state.day = today(); render(); scrollTo(0, 0); }
  else if ('add' in d) openDialog(null, d.add === 'day' && state.day !== today() ? state.day : null);
  else if (d.quick) { const n = new Date(); put({ id: newId(), drink: d.quick, ml: amountOf(d.quick), at: `${dayOf(n)}T${timeOf(n)}` }, `${DRINKS[d.quick].name} hinzugefügt`); }
  else if (d.edit) openDialog(state.entries.find(x => x.id === d.edit));
  else if (d.del) drop(d.del);
  else if (d.range) { state.range = +d.range; render(); }
  else if (d.day) { state.tab = 'tag'; state.day = d.day; render(); scrollTo(0, 0); }
  else if (d.goal) setSettings({ ...state.settings, goal: +d.goal });
  else if (b.id === 'day-prev') { state.day = shift(state.day, -1); render(); }
  else if (b.id === 'day-next') { state.day = shift(state.day, 1); render(); }
  else if (b.id === 'toast-undo') { $('toast').hidden = true; undo?.(); undo = null; }
  else if (b.id === 'wipe') {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich alle Einträge endgültig löschen?'; return; }
    const old = state.entries;
    commit(() => state.entries = [], () => state.entries = old, () => Store.wipe(old)).then(ok => ok && toast('Alle Einträge gelöscht'));
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'day-pick' && t.value) { state.day = t.value > today() ? today() : t.value; render(); }
  if (t.id === 'set-goal') { t.value = clamp(+t.value || 2000, 500, 6000); setSettings({ ...state.settings, goal: +t.value }); }
  if (t.dataset.amount) { const k = t.dataset.amount; t.value = clamp(+t.value || DRINKS[k].ml, 10, 3000); setSettings({ ...state.settings, amounts: { ...state.settings.amounts, [k]: +t.value } }); }
});
let shown = today();
setInterval(() => { if (shown !== today()) { shown = today(); render(); } }, 30000); // neuer Tag, leeres Glas

/* ---------- start ---------- */
const valid = e => e && DRINKS[e.drink] && e.ml > 0 && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(e.at);
window.App = {
  data({ entries, settings, partial }) {
    if (entries) state.entries = entries.filter(valid).map(e => ({ id: String(e.id), drink: e.drink, ml: +e.ml, at: e.at }));
    if (settings) state.settings = { goal: clamp(+settings.goal || 2000, 500, 6000), amounts: Object.fromEntries(KEYS.filter(k => +settings.amounts?.[k] > 0).map(k => [k, +settings.amounts[k]])) };
    if (partial !== undefined) state.partial = partial;
    state.ready = true; render();
  },
  signedOut() { state.ready = false; state.entries = []; state.tab = 'heute'; $('nav').hidden = true; },
  toast,
};
function snapshot() {
  return { tab: state.tab, day: state.day, range: state.range, dlg: $('dlg').open ? { entry: editing, drink: document.querySelector('[name=drink]:checked')?.value, ml: $('dlg-ml').value, date: $('dlg-date').value, time: $('dlg-time').value, stamped } : null };
}
$('dlg').addEventListener('input', () => window.claude?.hot?.snapshot?.(snapshot));
function start(kept) {
  if (kept?.tab && VIEWS[kept.tab]) Object.assign(state, { tab: kept.tab, day: kept.day || today(), range: kept.range === 30 ? 30 : 7 });
  if (kept?.dlg) {
    openDialog(kept.dlg.entry); $('drink-' + kept.dlg.drink).checked = true;
    $('dlg-ml').value = kept.dlg.ml; $('dlg-date').value = kept.dlg.date; $('dlg-time').value = kept.dlg.time; stamped = kept.dlg.stamped;
  }
  Store.start();
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
