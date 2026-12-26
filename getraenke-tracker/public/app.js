// Oberfläche. Woher die Daten kommen, entscheidet store.js (window.Store).
{
const DRINKS = {
  wasser:    { name: 'Wasser',    ml: 250, color: '#3f9fee' },
  kaffee:    { name: 'Kaffee',    ml: 150, color: '#6b4226' },
  tee:       { name: 'Tee',       ml: 200, color: '#c47a1c' },
  saft:      { name: 'Saft',      ml: 200, color: '#ff8a1f' },
  softdrink: { name: 'Softdrink', ml: 330, color: '#d2355a' },
  milch:     { name: 'Milch',     ml: 200, color: '#fff6e3' },
  cola:      { name: 'Cola',      ml: 330, color: '#33150f' },
  energy:    { name: 'Energydrink', ml: 250, color: '#a9cf2e' },
};
const KEYS = Object.keys(DRINKS);
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = n => I18N.num(Math.round(n));
const mls = n => t('{n} ml', { n: num(n) });
const drinkName = k => t(DRINKS[k].name); // DRINKS[k].name bleibt deutsch, denn so steht es in Backups
const p2 = n => String(n).padStart(2, '0');
const dayOf = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const timeOf = d => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const shift = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return dayOf(d); };
const today = () => dayOf(new Date());
const newId = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

const state = { tab: 'heute', day: today(), range: 7, chart: 'linie', entries: [], settings: { goal: 2000, amounts: {} }, ready: false };
try { if (localStorage.getItem('chart') === 'balken') state.chart = 'balken'; } catch { /* ohne Speicher gilt die Linie */ }
let editing = null, undo = null, toastTimer;

const amountOf = k => state.settings.amounts?.[k] || DRINKS[k].ml;
const ofDay = day => state.entries.filter(e => e.at.slice(0, 10) === day).sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : 1);
const total = list => list.reduce((s, e) => s + e.ml, 0);
const daySums = () => { const m = new Map(); for (const e of state.entries) { const d = e.at.slice(0, 10); m.set(d, (m.get(d) || 0) + e.ml); } return m; };

/* ---------- drawing ---------- */
const icon = k => {
  const c = DRINKS[k].color, cup = k === 'kaffee' || k === 'tee';
  return `<svg class="ico" viewBox="0 0 34 34" aria-hidden="true" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${k === 'energy'
    ? `<path d="M10 8l2-3h10l2 3v19l-2 3H12l-2-3z" fill="${c}"/><path d="M10 8h14M10 27h14"/><path d="M18 12l-4 6h6l-4 6"/>`
    : cup
    ? `<path d="M6 14h18v7a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7z" fill="${c}"/><path d="M24 16h2a3.500 3.500 0 0 1 0 7h-2.500M11 9c0-2 2-2 2-4M17 9c0-2 2-2 2-4"/>`
    : `<path d="M9.500 13h15l-1.400 15a2 2 0 0 1-2 2h-8.200a2 2 0 0 1-2-2z" fill="${c}" stroke="none"/><path d="M8.500 5h17l-2.300 23a2 2 0 0 1-2 2h-8.400a2 2 0 0 1-2-2z"/>${k === 'cola' ? '<path d="M17 20l3-18 5-1"/>' : ''}`}</svg>`;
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
    <text x="28" y="${y(goal) + 5}" text-anchor="end" style="font-weight:700">${t('Ziel')}</text></svg>`;
}
window.drawGlass = glass;

// Offener Ring, unten beginnend. Am Ziel ist er geschlossen gefüllt (bei den kleinen Tagesringen).
const ring = part => `<svg viewBox="0 0 120 120" aria-hidden="true"><path pathLength="100" d="M35 103.300A50 50 0 1 1 85 103.300"/>${part > 0
  ? `<path class="on" pathLength="100" stroke-dasharray="${(Math.min(part, 1) * 100).toFixed(1)} 200" d="M35 103.300A50 50 0 1 1 85 103.300"/>` : ''}</svg>`;

const logList = (list, empty) => list.length ? `<ul class="log">${[...list].reverse().map(e => `<li>${icon(e.drink)}
  <span class="what">${drinkName(e.drink)}<small>${esc(t('{time} Uhr', { time: e.at.slice(11, 16) }))}</small></span><b>${mls(e.ml)}</b>
  <button data-edit="${esc(e.id)}" aria-label="${t('{drink} bearbeiten', { drink: drinkName(e.drink) })}"><svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/></svg></button>
  <button data-del="${esc(e.id)}" aria-label="${t('{drink} löschen', { drink: drinkName(e.drink) })}"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button></li>`).join('')}</ul>`
  : `<p class="empty">${empty}</p>`;

const card = (title, value, wide, extra = '') => `<div class="${wide ? 'wide' : ''}"><dt>${title}</dt><dd>${value}</dd>${extra}</div>`;
const drinkCards = list => `<dl class="cards">${KEYS.map(k => [k, list.filter(e => e.drink === k)]).filter(x => x[1].length).sort((a, b) => b[1].length - a[1].length)
  .map(([k, l]) => card(icon(k) + drinkName(k), `<bdi dir="ltr">${num(l.length)} ×</bdi>`, false, `<dd class="note">${mls(total(l))}</dd>`)).join('')}</dl>`;

// Linie durch alle Punkte, ohne über- oder unterzuschwingen (monotone kubische Interpolation).
function curve(pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return pts.reduce((path, [x, y], i) => {
    if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const [px, py] = pts[i - 1], h = (x - px) / 3;
    return path + `C${(px + h).toFixed(1)} ${(py + m[i - 1] * h).toFixed(1)} ${(x - h).toFixed(1)} ${(y - m[i] * h).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }, '');
}
function drawLine() {
  const svg = $('line');
  if (!svg) return;
  const w = svg.clientWidth, h = svg.clientHeight, v = svg.dataset.v.split(',').map(Number), r = v.length > 14 ? 3 : 5.5;
  const pts = v.map((f, i) => [(I18N.rtl ? v.length - i - .5 : i + .5) * w / v.length, h - f * h]);
  svg.innerHTML = `<path d="${curve(pts)}"/>` + pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`).join('');
}
addEventListener('resize', drawLine);

/* ---------- views ---------- */
function overview(sum, goal) {
  const sums = daySums(), end = today(), week = Array.from({ length: 7 }, (_, i) => shift(end, i - 6)), used = week.map(d => sums.get(d) || 0).filter(Boolean);
  const from = shift(end, -29), recent = state.entries.filter(e => e.at.slice(0, 10) >= from);
  const fav = KEYS.map(k => [k, recent.filter(e => e.drink === k)]).sort((a, b) => b[1].length - a[1].length || total(b[1]) - total(a[1]))[0];
  return `<section class="overview"><h2>${t('Übersicht')}</h2>
    <div class="dial"><p><b>${mls(Math.max(goal - sum, 0))}</b>${t('noch offen')}</p><div class="ring">${ring(sum / goal)}<strong>${t('{n} %', { n: num(sum / goal * 100) })}</strong></div><p><b>${mls(goal)}</b>${t('Tagesziel')}</p></div>
    <dl class="cards"><div class="wide"><dt>${t('Ø 7 Tage')}</dt><dd>${used.length ? mls(used.reduce((a, b) => a + b) / used.length) : '–'}</dd></div>
      <div class="wide"><dt>${t('Lieblingsgetränk')}</dt><dd class="fav">${fav[1].length ? icon(fav[0]) + drinkName(fav[0]) : '–'}</dd></div></dl>
    <div class="week">${week.map(d => { const v = sums.get(d) || 0, date = parseDay(d); return `<button data-day="${d}" class="${v >= goal ? 'full' : ''}" ${d === end ? 'aria-current="date"' : ''} aria-label="${I18N.date(date, { weekday: 'long', day: 'numeric', month: 'long' })}: ${t('{a} von {b}', { a: num(v), b: mls(goal) })}">
      ${I18N.weekday(date)}<span class="ring">${ring(v / goal)}<b>${date.getDate()}</b></span></button>`; }).join('')}</div></section>`;
}
const VIEWS = {
  heute() {
    const list = ofDay(today()), sum = total(list), goal = state.settings.goal, left = goal - sum;
    return `<div class="today"><div class="hero">${glass(list, goal, t('{a} von {b} ml getrunken', { a: num(sum), b: num(goal) }))}
      <div class="level"><strong>${num(sum)}</strong><span>${t('von {n} ml', { n: num(goal) })}</span>
      <p>${left > 0 ? I18N.count('glasses', Math.ceil(left / amountOf('wasser'))) : left ? t('Tagesziel erreicht, {n} ml darüber.', { n: num(-left) }) : t('Tagesziel erreicht.')}</p></div></div>
      <div class="pane"><h2>${t('Schnell hinzufügen')}</h2>
      <div class="quick">${KEYS.map(k => `<button id="quick-${k}" data-quick="${k}">${icon(k)}${drinkName(k)}<small>${mls(amountOf(k))}</small></button>`).join('')}</div>
      ${overview(sum, goal)}
      <section><h2>${t('Heute getrunken')}</h2>${logList(list, t('Noch nichts eingetragen. Tippen Sie oben auf Ihr erstes Getränk.'))}</section></div></div>`;
  },
  tag() {
    const list = ofDay(state.day), sum = total(list), goal = state.settings.goal;
    return `<div class="pane"><div class="daynav"><button id="day-prev" aria-label="${t('Vorheriger Tag')}">‹</button>
      <input id="day-pick" type="date" aria-label="${t('Tag wählen')}" value="${state.day}" max="${today()}">
      <button id="day-next" aria-label="${t('Nächster Tag')}" ${state.day >= today() ? 'disabled' : ''}>›</button></div>
      <h2>${I18N.date(parseDay(state.day), { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      <p class="sum"><strong>${mls(sum)}</strong> <span>${t('{p} % von {n} ml', { p: num(sum / goal * 100), n: num(goal) })}</span></p>
      <div class="meter">${KEYS.map(k => { const ml = total(list.filter(e => e.drink === k)); return ml ? `<i style="width:${ml / Math.max(goal, sum) * 100}%;background:${DRINKS[k].color}"></i>` : ''; }).join('')}</div>
      ${logList(list, t('An diesem Tag ist nichts eingetragen.'))}
      <button data-add="day">${t('Getränk für diesen Tag hinzufügen')}</button></div>`;
  },
  statistik() {
    const n = state.range, goal = state.settings.goal, end = today(), sums = daySums(), of = d => sums.get(d) || 0;
    const span = (from, len) => Array.from({ length: len }, (_, i) => shift(from, i));
    const mean = ds => { const v = ds.map(of).filter(Boolean); return v.length ? v.reduce((a, b) => a + b) / v.length : 0; };
    const fmt = (d, o) => I18N.date(parseDay(d), o);
    const start = shift(end, 1 - n), days = span(start, n), prev = mean(span(shift(start, -n), n)), avg = mean(days);
    // Tage einzeln, bei 90 Tagen je Woche, bei einem Jahr je Monat (Schnitt der Tage mit Einträgen)
    let bars;
    if (n <= 30) bars = days.map((d, i) => ({ v: of(d), day: d, name: fmt(d, { day: 'numeric', month: 'long' }), label: n === 7 ? I18N.weekday(parseDay(d)) : i % 7 === 1 ? fmt(d, { day: 'numeric', month: 'numeric' }) : '' }));
    else if (n === 90) bars = Array.from({ length: 13 }, (_, i) => { const w = span(shift(end, (i - 13) * 7 + 1), 7); return { v: mean(w), name: t('Woche ab {day}', { day: fmt(w[0], { day: 'numeric', month: 'long' }) }), label: i % 3 === 0 ? fmt(w[0], { day: 'numeric', month: 'numeric' }) : '' }; });
    else bars = Array.from({ length: 12 }, (_, i) => { const e = parseDay(end), m = dayOf(new Date(e.getFullYear(), e.getMonth() - 11 + i, 1)); return { v: mean([...sums.keys()].filter(d => d.slice(0, 7) === m.slice(0, 7))), name: fmt(m, { month: 'long', year: 'numeric' }), label: I18N.rtl ? String(+m.slice(5, 7)) : fmt(m, { month: 'short' }).slice(0, 3) }; });
    const max = Math.max(goal * 1.15, ...bars.map(b => b.v)) * 1.05, step = max > 5000 ? 2000 : max > 2400 ? 1000 : 500, pos = v => v / max * 100;
    const list = state.entries.filter(e => e.at.slice(0, 10) >= start && e.at.slice(0, 10) <= end), line = state.chart === 'linie';
    const best = days.reduce((m, d) => of(d) > of(m) ? d : m, start), diff = prev && avg ? Math.round((avg / prev - 1) * 100) : null;
    const first = [...sums.keys()].sort()[0]; // Tage davor zählen nicht als "ohne Einträge", der laufende Tag auch nicht
    let run = 0, d = of(end) >= goal ? end : shift(end, -1);
    while (of(d) >= goal) { run++; d = shift(d, -1); }
    const ml = v => v ? mls(v) : '–', ranges = [[7, t('7 Tage')], [30, t('30 Tage')], [90, t('90 Tage')], [365, t('1 Jahr')]], rangeName = ranges.find(x => x[0] === n)[1];
    const seg = (key, all, now) => `<div class="seg">${all.map(([k, label]) => `<button id="${key}-${k}" data-${key}="${k}" aria-pressed="${k === now}">${label}</button>`).join('')}</div>`;
    return `<div class="pane"><div class="top"><h2>${{ 7: t('Ihre letzten 7 Tage'), 30: t('Ihre letzten 30 Tage'), 90: t('Ihre letzten 90 Tage'), 365: t('Ihr letztes Jahr') }[n]}</h2>${seg('range', ranges, n)}</div>
      <div class="top"><p class="key"><span>${t('Ziel {n} ml', { n: num(goal) })}</span>${avg ? `<span class="avg">${t('Ø {n} ml', { n: num(avg) })}</span>` : ''}</p>${seg('chart', [['linie', t('Linie')], ['balken', t('Balken')]], state.chart)}</div>
      <div class="chart ${line ? 'lines' : ''}">
        ${Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => `<div class="grid" style="bottom:${pos(i * step)}%"><span>${num(i * step)}</span></div>`).join('')}
        ${bars.map(b => `<button class="${b.v >= goal ? 'hit' : ''}" ${b.day ? `data-day="${b.day}"` : 'disabled'} aria-label="${b.name}: ${mls(b.v)}">${line ? '' : `<i style="height:${pos(b.v)}%"></i>`}</button>`).join('')}
        ${line ? `<svg id="line" aria-hidden="true" data-v="${bars.map(b => (b.v / max).toFixed(4))}"></svg>` : ''}
        <div class="goal" style="bottom:${pos(goal)}%"></div>
        ${avg ? `<div class="goal avg" style="bottom:${pos(avg)}%"></div>` : ''}</div>
      <div class="days ${line ? 'lines' : ''}" aria-hidden="true">${bars.map(b => `<span>${b.label}</span>`).join('')}</div>
      <dl class="cards">${card(t('Heute'), mls(of(end)))}${card(t('Ø 7 Tage'), ml(mean(span(shift(end, -6), 7))))}${card(t('Ø 30 Tage'), ml(mean(span(shift(end, -29), 30))))}
        ${card(`${t('Insgesamt')} (${rangeName})`, t('{n} l', { n: I18N.num(total(list) / 1000, { maximumFractionDigits: 1 }) }), true)}${card(`${t('Ohne Eintrag')} (${rangeName})`, first ? I18N.count('days', days.filter(x => x >= first && x < end && !of(x)).length) : '–', true)}
        ${card(`${t('Ziel erreicht')} (${rangeName})`, t('{a} von {b}', { a: days.filter(x => of(x) >= goal).length, b: n }), true)}${card(t('Tage in Folge am Ziel'), run, true)}
        ${card(of(best) ? t('Bester Tag, {day}', { day: fmt(best, { day: 'numeric', month: 'long' }) }) : t('Bester Tag'), ml(of(best)), true)}${card(t('Gegenüber vorher'), diff === null ? '–' : `<bdi dir="ltr">${diff > 0 ? '+' : diff < 0 ? '−' : ''}${t('{n} %', { n: num(Math.abs(diff)) })}</bdi>`, true)}</dl>
      <p class="note">${n <= 30 ? t('Tippen Sie im Diagramm auf einen Tag, um ihn zu öffnen.') : n === 90 ? t('Das Diagramm zeigt den Tagesschnitt je Woche.') : t('Das Diagramm zeigt den Tagesschnitt je Monat.')} ${t('Der Schnitt (Ø) zählt nur Tage mit Einträgen.')}</p>
      <section><h2>${t('Was Sie trinken')}</h2>${list.length ? drinkCards(list) : `<p class="empty">${t('Sobald Sie etwas eintragen, sehen Sie hier, was Sie wie oft trinken.')}</p>`}</section></div>`;
  },
  mehr() {
    return `<div class="pane"><div class="goalset"><h2><label for="set-goal">${t('Tagesziel in ml')}</label></h2>
      <input id="set-goal" type="number" inputmode="numeric" min="500" max="6000" step="50" value="${state.settings.goal}">
      <div class="chips">${[1500, 2000, 2500, 3000].map(g => `<button data-goal="${g}">${num(g)}</button>`).join('')}</div></div>
      <section><h2>${t('Sprache')}</h2><div style="margin-top:12px">${I18N.picker()}</div></section>
      <section><h2>${t('Übliche Mengen in ml')}</h2><div class="opts" style="margin-top:14px">${KEYS.map(k => `<label for="set-${k}">${icon(k)}${drinkName(k)}<input id="set-${k}" data-amount="${k}" type="number" inputmode="numeric" min="10" max="3000" value="${amountOf(k)}"></label>`).join('')}</div></section>
      <section id="account"></section>
      <section><h2>${t('Daten')}</h2><p style="margin:8px 0 14px">${I18N.count('saved', state.entries.length)}</p>
      <div class="chips"><button id="exp-csv" ${state.entries.length ? '' : 'disabled'}>${t('Als Tabelle (CSV) sichern')}</button><button id="exp-json" ${state.entries.length ? '' : 'disabled'}>${t('Backup (JSON) sichern')}</button></div>
      <p style="margin:20px 0 8px"><label for="imp"><b>${t('Backup einlesen')}</b></label></p><input id="imp" type="file" accept=".json,application/json">
      <p class="note" style="margin:6px 0 24px">${t('Auch Backups aus dem bisherigen Getränke-Tracker funktionieren.')}</p>
      <button class="danger" id="wipe" ${state.entries.length ? '' : 'disabled'}>${t('Alle Einträge löschen')}</button></section>${Store.version ? `<p class="note" id="version">${esc(Store.version())}</p>` : ''}</div>`;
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
  drawLine();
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
  $('toast').hidden = true; undo = null; // ein altes „Rückgängig“ darf nicht die neue Aktion treffen
  change(); render();
  try { await save(); return true; }
  catch (err) { console.error(err); revert(); render(); toast(err.text || t('Nicht gespeichert. Prüfen Sie die Verbindung und versuchen Sie es erneut.')); return false; }
}
const without = id => state.entries.filter(e => e.id !== id);
async function put(entry, text) {
  const before = state.entries.find(e => e.id === entry.id);
  const ok = await commit(() => state.entries = [...without(entry.id), entry],
    () => state.entries = before ? [...without(entry.id), before] : without(entry.id), () => Store.save(entry, before));
  if (ok && text) toast(text, () => before ? put(before) : drop(entry.id, false));
}
async function drop(id, tell = true) {
  const e = state.entries.find(x => x.id === id);
  if (!e) return;
  const ok = await commit(() => state.entries = without(id), () => state.entries = [...without(id), e], () => Store.remove(e));
  if (ok && tell) toast(t('{drink} gelöscht', { drink: drinkName(e.drink) }), () => put(e));
}
function setSettings(next) {
  const old = state.settings;
  return commit(() => state.settings = next, () => state.settings = old, () => Store.saveSettings(next))
    .then(ok => ok && toast(t('Einstellungen gespeichert')));
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(v)));

/* ---------- backup ---------- */
const byTime = () => [...state.entries].sort((a, b) => a.at < b.at ? -1 : 1);
async function exportAs(kind) {
  const text = kind === 'csv'
    ? '\ufeff' + [t('Datum'), t('Uhrzeit'), t('Getränk'), t('Menge in ml')].join(';') + '\r\n' + byTime().map(e => `${e.at.slice(8, 10)}.${e.at.slice(5, 7)}.${e.at.slice(0, 4)};${e.at.slice(11, 16)};${drinkName(e.drink)};${e.ml}`).join('\r\n')
    : JSON.stringify({ exportDate: new Date().toISOString(), dailyGoal: state.settings.goal, totalEntries: state.entries.length, entries: byTime().map(e => ({ id: e.id, beverageName: DRINKS[e.drink].name, amount: e.ml, timestamp: new Date(e.at).toISOString() })) }, null, 1);
  try { await Store.download(`getraenke-tracker-${today()}.${kind}`, text); }
  catch (err) { if (err?.code !== 'declined') { console.error(err); toast(t('Die Datei konnte hier nicht gesichert werden. Öffnen Sie die App im Browser.')); } }
}
async function importFile(file) {
  let list, goal;
  try {
    const d = JSON.parse(await file.text());
    goal = +d.dailyGoal;
    list = d.entries.map(e => {
      const drink = KEYS.find(k => DRINKS[k].name === e.beverageName), t = new Date(e.timestamp);
      return { id: /^e[a-z0-9]{5,39}$/.test(e.id) ? e.id : 'i' + String(e.id).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 38).padStart(6, '0'), drink, ml: Math.round(e.amount), at: isNaN(t) ? '' : `${dayOf(t)}T${timeOf(t)}` };
    }).filter(e => e.drink && e.at >= '2020' && e.ml >= 10 && e.ml <= 3000);
  } catch { return toast(t('Diese Datei ist kein lesbares Backup. Wählen Sie die JSON-Datei aus dem Export.')); }
  if (!list.length) return toast(t('In dieser Datei stehen keine Einträge.'));
  const old = state.entries, ids = new Set(list.map(e => e.id)), first = !old.length;
  const ok = await commit(() => state.entries = [...old.filter(e => !ids.has(e.id)), ...list], () => state.entries = old, () => Store.importAll(list, old));
  if (ok && first && goal >= 500 && goal <= 6000) await setSettings({ ...state.settings, goal: Math.round(goal) });
  if (ok) toast(I18N.count('imported', list.length));
}

/* ---------- dialog ---------- */
$('dlg-drinks').insertAdjacentHTML('beforeend', KEYS.map(k => `<label for="drink-${k}"><input type="radio" name="drink" id="drink-${k}" value="${k}">${icon(k)}<span data-t>${DRINKS[k].name}</span></label>`).join(''));
I18N.apply();
let stamped = true; // Zeit folgt der Uhr, bis sie geändert wird
function openDialog(entry, day) {
  const now = new Date();
  editing = entry || null; stamped = !entry && !day;
  $('dlg-title').textContent = entry ? t('Eintrag bearbeiten') : t('Getränk hinzufügen');
  $('dlg-save').textContent = entry ? t('Änderungen speichern') : t('Hinzufügen');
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
  if (at > nowAt) { $('dlg-error').textContent = t('Dieser Zeitpunkt liegt in der Zukunft. Wählen Sie eine frühere Uhrzeit.'); return; }
  const drink = document.querySelector('[name=drink]:checked').value;
  const entry = { id: editing?.id || newId(), drink, ml: clamp(+$('dlg-ml').value, 10, 3000), at };
  const text = editing ? t('Änderungen gespeichert') : t('{drink} hinzugefügt', { drink: drinkName(drink) });
  $('dlg').close();
  put(entry, text);
});

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.lang) I18N.set(d.lang);
  else if (d.tab) { state.tab = d.tab; if (d.tab === 'tag') state.day = today(); render(); scrollTo(0, 0); }
  else if ('add' in d) openDialog(null, d.add === 'day' && state.day !== today() ? state.day : null);
  else if (d.quick) { const n = new Date(); put({ id: newId(), drink: d.quick, ml: amountOf(d.quick), at: `${dayOf(n)}T${timeOf(n)}` }, t('{drink} hinzugefügt', { drink: drinkName(d.quick) })); }
  else if (d.edit) openDialog(state.entries.find(x => x.id === d.edit));
  else if (d.del) drop(d.del);
  else if (d.range) { state.range = +d.range; render(); }
  else if (d.chart) { state.chart = d.chart; try { localStorage.setItem('chart', d.chart); } catch { /* gilt dann nur bis zum Schließen */ } render(); }
  else if (d.day) { state.tab = 'tag'; state.day = d.day; render(); scrollTo(0, 0); }
  else if (d.goal) setSettings({ ...state.settings, goal: +d.goal });
  else if (b.id === 'day-prev') { state.day = shift(state.day, -1); render(); }
  else if (b.id === 'day-next') { state.day = shift(state.day, 1); render(); }
  else if (b.id === 'toast-undo') { $('toast').hidden = true; undo?.(); undo = null; }
  else if (b.id === 'exp-csv') exportAs('csv');
  else if (b.id === 'exp-json') exportAs('json');
  else if (b.id === 'wipe') {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('Wirklich alle Einträge endgültig löschen?'); return; }
    const old = state.entries;
    commit(() => state.entries = [], () => state.entries = old, () => Store.wipe(old)).then(ok => ok && toast(t('Alle Einträge gelöscht')));
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'day-pick' && t.value) { state.day = t.value > today() ? today() : t.value; render(); }
  if (t.id === 'imp' && t.files[0]) { const f = t.files[0]; t.value = ''; t.blur(); importFile(f); }
  if (t.id === 'set-goal') { t.value = clamp(+t.value || 2000, 500, 6000); setSettings({ ...state.settings, goal: +t.value }); }
  if (t.dataset.amount) { const k = t.dataset.amount; t.value = clamp(+t.value || DRINKS[k].ml, 10, 3000); setSettings({ ...state.settings, amounts: { ...state.settings.amounts, [k]: +t.value } }); }
});
document.addEventListener('app-language', () => { $('toast').hidden = true; render(); });
let shown = today();
setInterval(() => { if (shown !== today()) { shown = today(); render(); } }, 30000); // neuer Tag, leeres Glas

/* ---------- start ---------- */
const valid = e => e && DRINKS[e.drink] && e.ml > 0 && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(e.at);
window.App = {
  data({ entries, settings }) {
    if (entries) state.entries = entries.filter(valid).map(e => ({ id: String(e.id), drink: e.drink, ml: +e.ml, at: e.at }));
    if (settings) state.settings = { goal: clamp(+settings.goal || 2000, 500, 6000), amounts: Object.fromEntries(KEYS.filter(k => +settings.amounts?.[k] > 0).map(k => [k, +settings.amounts[k]])) };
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
  if (kept?.tab && VIEWS[kept.tab]) Object.assign(state, { tab: kept.tab, day: kept.day || today(), range: [30, 90, 365].includes(kept.range) ? kept.range : 7 });
  if (kept?.dlg) {
    openDialog(kept.dlg.entry); $('drink-' + kept.dlg.drink).checked = true;
    $('dlg-ml').value = kept.dlg.ml; $('dlg-date').value = kept.dlg.date; $('dlg-time').value = kept.dlg.time; stamped = kept.dlg.stamped;
  }
  Store.start();
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
