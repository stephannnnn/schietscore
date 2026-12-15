import { TARGETS, DISCIPLINES, DISC_GROUPS, CALIBERS, scoreShot, borderDistance, unitMm, groupStats, competition, ringDia, lowRing, sheetName, extent } from './targets.js';
import { analyse, advies, serieAdvies, oorzaken, sectorOf, SECTORS } from './advies.js';
import { loadImage, analyze } from './detect.js';
import { drawScene, drawTarget, drawHeat, fitView, targetThumb } from './render.js';
import { db, uid } from './db.js';

// ---------- hulpjes ----------
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = {
  menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
  back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  camera: 'M12 15.2A3.2 3.2 0 1 0 12 8.8a3.2 3.2 0 0 0 0 6.4zM9 2 7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z',
  edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  del: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
  trophy: 'M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z',
  check: 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
  info: 'M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z',
  image: 'M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z',
  folder: 'M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z',
  target: 'M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0 0 13 3.06V1h-2v2.06A8.994 8.994 0 0 0 3.06 11H1v2h2.06A8.994 8.994 0 0 0 11 20.94V23h2v-2.06A8.994 8.994 0 0 0 20.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z',
  gear: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.47.47 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.48.48 0 0 0-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z',
  help: 'M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z',
  undo: 'M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z',
  fit: 'M3 5v4h2V5h4V3H5c-1.1 0-2 .9-2 2zm2 10H3v4c0 1.1.9 2 2 2h4v-2H5v-4zm14 4h-4v2h4c1.1 0 2-.9 2-2v-4h-2v4zm0-16h-4v2h4v4h2V5c0-1.1-.9-2-2-2z',
  doc: 'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z',
};
const ic = (n, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const ib = (n, act, label) => `<button class="ib" data-act="${act}" aria-label="${label}" title="${label}">${ic(n)}</button>`;
const nl = (v, d = 2) => Number(v).toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d });
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fdate = s => s ? s.split('-').reverse().join('-') : '';

// ---------- instellingen & schijven ----------
let settings = { decimals: false, need: 12, left: false };
let targetOverrides = [];
// oude opslag (ten/step/rings) omzetten naar een lijst ringdiameters
const migrateT = o => (o.d || o.kind === 'oval' || !o.ten) ? o : { ...o, kind: 'round', d: Array.from({ length: Math.max(1, Math.min(10, o.rings || 10)) }, (_, i) => +(o.ten + i * o.step).toFixed(2)) };
const targets = () => {
  const ov = targetOverrides.map(migrateT);
  const list = TARGETS.map(t => ({ ...t, ...(ov.find(o => o.id === t.id) || {}) }));
  return list.concat(ov.filter(o => o.custom && !TARGETS.some(t => t.id === o.id)));
};
const tgt = id => targets().find(t => t.id === id) || targets()[0];
const discOf = abbr => DISCIPLINES.find(d => d.abbr === abbr) || { abbr, name: abbr };
const saveSettings = () => db.put('kv', settings, 'settings');

// ---------- navigatie ----------
const stack = [];
let skipPop = 0;
const backWaiters = [];
const modals = [];
function go(view, params = {}, replace = false) {
  if (replace && stack.length) stack[stack.length - 1] = { view, params };
  else { stack.push({ view, params }); history.pushState({ d: stack.length }, ''); }
  render();
}
const back = () => history.back();
window.addEventListener('popstate', async () => {
  if (skipPop) { skipPop--; backWaiters.shift()?.(); return; }
  if (modals.length) { modals[modals.length - 1].close(null, true); return; }
  if ($('#drawer').classList.contains('open')) { $('#drawer').classList.remove('open'); history.pushState({ d: stack.length }, ''); return; }
  const cur = stack[stack.length - 1];
  if (cur?.guard && !(await cur.guard())) { history.pushState({ d: stack.length }, ''); return; }
  if (stack.length > 1) { stack.pop(); render(); }
  else history.pushState({ d: 1 }, ''); // blijf in de app
});

// ---------- modals ----------
function modal(html, cls = '') {
  const el = document.createElement('div');
  el.className = 'modal ' + cls;
  el.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`;
  $('#modals').appendChild(el);
  history.pushState({ m: 1 }, '');
  let done;
  const p = new Promise(r => { done = r; });
  const m = {
    el, p,
    close(v, fromPop) {
      if (m.closed) return; m.closed = true;
      el.remove(); modals.splice(modals.indexOf(m), 1);
      if (!fromPop) {
        // wacht tot history.back() is afgehandeld; anders raakt de geschiedenis uit de pas
        // als er meteen daarna een nieuw scherm wordt geopend en de terugknop dan niet meer werkt
        skipPop++;
        let fin = false;
        const w = () => { if (fin) return; fin = true; clearTimeout(tm); const i = backWaiters.indexOf(w); if (i >= 0) backWaiters.splice(i, 1); done(v); };
        const tm = setTimeout(() => { if (!fin) { skipPop = Math.max(0, skipPop - 1); w(); } }, 400);
        backWaiters.push(w);
        history.back();
      } else done(v);
    },
  };
  modals.push(m);
  el.addEventListener('click', e => {
    if (e.target === el) m.close(null);
    const b = e.target.closest('[data-v]');
    if (b) m.close(b.dataset.v);
  });
  return m;
}
const ask = (title, msg, btns = [['Annuleer', ''], ['OK', 'ok', 'pri']]) =>
  modal(`<h3>${esc(title)}</h3><div>${msg}</div><div class="acts">${btns.map(([l, v, c]) => `<button class="btn ${c || ''}" data-v="${v}">${esc(l)}</button>`).join('')}</div>`).p;
const toastMsg = (title, msg) => ask(title, msg, [['OK', 'ok', 'pri']]);
function choose(title, opts, extra = '') {
  return modal(`<h3>${esc(title)}</h3>${extra}${opts.map(o => `<button class="choice ${o.sel ? 'sel' : ''}" data-v="${esc(o.value)}">${esc(o.label)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`).join('')}<div class="acts"><button class="btn" data-v="">Annuleer</button></div>`).p;
}
function progress(title) {
  const el = document.createElement('div');
  el.className = 'modal';
  el.innerHTML = `<div class="box"><h3>${esc(title)}</h3><div class="pm mute">Bezig…</div><div class="prog"><i></i></div></div>`;
  $('#modals').appendChild(el);
  return { set(msg, p) { $('.pm', el).textContent = msg; $('i', el).style.width = Math.round(p * 100) + '%'; }, close() { el.remove(); } };
}

// ---------- layout ----------
function bar(title, left = 'menu', right = '', sub = '') {
  $('#bar').innerHTML = (left === 'menu' ? ib('menu', 'drawer', 'Menu') : ib(left, 'back', 'Terug'))
    + `<h1>${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</h1>` + right;
}
function fab(icon, act, label) { $('#fabs').innerHTML = icon ? `<button class="fab" data-act="${act}" aria-label="${label}">${ic(icon)}</button>` : ''; }
const view = () => $('#view');

const NAV = [['home', 'folder', 'Disciplines'], ['comp', 'trophy', 'Competitie'], ['targets', 'target', 'Schijven'], ['settings', 'gear', 'Instellingen'], ['help', 'help', 'Help']];
function renderNav(cur) {
  $('#nav').innerHTML = `<div class="brand"><img src="icons/icon.svg" alt="">Schijfscan</div>`
    + NAV.map(([v, i, l]) => `<a href="#" data-nav="${v}" class="${cur === v ? 'cur' : ''}">${ic(i)}${l}</a>`).join('');
}

const VIEWS = {};
async function render() {
  const cur = stack[stack.length - 1];
  window.scrollTo(0, 0);
  fab('');
  edCleanup?.();
  edCleanup = null;
  await VIEWS[cur.view](cur.params, cur);
}

// globale klikafhandeling
document.addEventListener('click', async e => {
  const nav = e.target.closest('[data-nav]');
  if (nav) {
    e.preventDefault();
    $('#drawer').classList.remove('open');
    stack.length = 0; stack.push({ view: nav.dataset.nav, params: {} });
    history.replaceState({ d: 1 }, '');
    render(); return;
  }
  if (e.target.closest('[data-close]')) { $('#drawer').classList.remove('open'); return; }
  const a = e.target.closest('[data-act]');
  if (!a) return;
  const act = a.dataset.act;
  if (act === 'drawer') { renderNav(stack[0]?.view); $('#drawer').classList.add('open'); return; }
  if (act === 'back') { back(); return; }
  const cur = stack[stack.length - 1];
  cur?.handlers?.[act]?.(a, e);
});

// ---------- views: disciplines ----------
async function loadAll() {
  const [folders, cards] = await Promise.all([db.all('folders'), db.all('cards')]);
  return { folders: folders.sort((a, b) => (a.order ?? a.created) - (b.order ?? b.created)), cards };
}
const folderTitle = f => `${discOf(f.disc).name}${f.disc ? ` (${f.disc})` : ''}`;
const cardTotal = c => c.total ?? 0;
// meerdere schijven per kaart (Militair Pistool, Service Pistol)
const sheetsOf = c => c.sheets?.length ? c.sheets : [{ geom: c.geom || null }];
const photoKey = (id, i) => i ? `${id}#${i}` : id;
const delPhotos = async c => { for (let i = 0; i < Math.max(3, sheetsOf(c).length); i++) await db.del('photos', photoKey(c.id, i)); };
const nSheets = f => Math.max(1, f?.sheets || 1);
const perSheet = f => Math.max(1, Math.round((f?.shots || 10) / nSheets(f)));
// totaal; bij meer treffers dan toegestaan op een schijf vervallen de hoogste
function shotsTotal(shots, f) {
  const n = nSheets(f), per = perSheet(f);
  if (n < 2) return shots.reduce((a, s) => a + s.score, 0);
  let tot = 0;
  for (let i = 0; i < Math.max(n, ...shots.map(s => (s.sh || 0) + 1)); i++) {
    const sc = shots.filter(s => (s.sh || 0) === i).map(s => s.score).sort((a, b) => b - a);
    tot += sc.slice(Math.max(0, sc.length - per)).reduce((a, b) => a + b, 0);
  }
  return tot;
}
const overSheets = (shots, f) => nSheets(f) < 2 ? [] : [...new Set(shots.map(s => s.sh || 0))].sort().map(i => [i, shots.filter(s => (s.sh || 0) === i).length]).filter(([, k]) => k > perSheet(f));
const discOptions = sel => Object.entries(DISC_GROUPS).map(([g, l]) => `<optgroup label="${esc(l)}">${DISCIPLINES.filter(d => d.g === g).map(d => `<option value="${d.abbr}" ${d.abbr === sel ? 'selected' : ''}>${esc(d.name)} (${d.abbr})</option>`).join('')}</optgroup>`).join('');

VIEWS.home = async (p, cur) => {
  bar('Disciplines', 'menu', ib('trophy', 'comp', 'Competitie') + ib('camera', 'scan', 'Scan kaart'));
  const { folders, cards } = await loadAll();
  if (!folders.length) {
    view().innerHTML = `<div class="empty"><b>Nog geen disciplines</b>Voeg per discipline (en wapen) een discipline toe. Tik op de oranje knop.<br><br>
      <button class="btn pri" data-act="add">${ic('plus')}Discipline toevoegen</button></div>`;
  } else {
    view().innerHTML = folders.map(f => {
      const t = tgt(f.target), n = cards.filter(c => c.folderId === f.id).length;
      return `<div class="row" data-act="open" data-id="${esc(f.id)}"><img class="thumb" alt="" src="${targetThumb(t)}">
        <div class="txt"><div class="t1">${esc(folderTitle(f))}</div><div class="t2">${esc(f.weapon || '')}</div>
        <div class="t3">${esc(f.cal)} | ${esc(t.name)} · ${n} kaart${n === 1 ? '' : 'en'}</div></div>
        <button class="ib" data-act="editf" data-id="${esc(f.id)}" aria-label="Discipline bewerken">${ic('info')}</button></div>`;
    }).join('');
  }
  fab('plus', 'add', 'Discipline toevoegen');
  cur.handlers = {
    add: () => go('folderEdit', {}),
    open: a => go('folder', { id: a.dataset.id }),
    editf: (a, e) => { e.stopPropagation(); go('folderEdit', { id: a.dataset.id }); },
    comp: () => go('comp'),
    scan: () => startScan(null),
  };
};

VIEWS.folderEdit = async (p, cur) => {
  const f = p.id ? await db.get('folders', p.id) : { id: uid(), disc: 'KKP', weapon: '', cal: '.22 LR', calMm: 5.6, target: 'issf10lp', shots: 10, sheets: 1, created: Date.now() };
  bar(p.id ? 'Discipline bewerken' : 'Nieuwe discipline', 'back', ib('check', 'save', 'Opslaan'));
  const tl = targets();
  view().innerHTML = `<div class="sec">
    <label class="f" for="fd">Discipline (interne competitie)</label>
    <select class="f" id="fd">${discOptions(f.disc)}</select>
    <label class="f" for="fw">Wapen (optioneel)</label><input class="f" id="fw" value="${esc(f.weapon)}" placeholder="bijv. Ruger Mk IV">
    <div class="grid2"><div><label class="f" for="fc">Kaliber</label>
    <select class="f" id="fc">${CALIBERS.map(c => `<option ${c.label === f.cal ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}<option value="_">Anders…</option></select></div>
    <div><label class="f" for="fm">Kogeldiameter (mm)</label><input class="f" id="fm" type="number" step="0.1" min="2" max="20" value="${f.calMm}"></div></div>
    <label class="f" for="ft">Schietkaart</label>
    <select class="f" id="ft">${tl.map(t => `<option value="${t.id}" ${t.id === f.target ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
    <div class="grid2"><div><label class="f" for="fs">Schoten per kaart</label><input class="f" id="fs" type="number" min="1" max="60" value="${f.shots}"></div>
    <div><label class="f" for="fh">Schijven per kaart</label><input class="f" id="fh" type="number" min="1" max="3" value="${nSheets(f)}"></div></div>
    ${p.id ? `<br><br><button class="btn red" data-act="del">${ic('del')}Discipline verwijderen</button>` : ''}
  </div>`;
  $('#fd').onchange = () => { const d = discOf($('#fd').value); if (d.target) $('#ft').value = d.target; if (d.shots) { $('#fs').value = d.shots; $('#fh').value = d.sheets || 1; } const c = CALIBERS.find(c => c.label === d.cal); if (c) { $('#fc').value = c.label; $('#fm').value = c.mm; } };
  $('#fc').onchange = () => { const c = CALIBERS.find(c => c.label === $('#fc').value); if (c) $('#fm').value = c.mm; };
  if (!p.id) $('#fd').onchange();
  cur.handlers = {
    save: async () => {
      const calSel = $('#fc').value;
      Object.assign(f, { disc: $('#fd').value, weapon: $('#fw').value.trim(), cal: calSel === '_' ? `${$('#fm').value} mm` : calSel, calMm: parseFloat($('#fm').value) || 5.6, target: $('#ft').value, shots: parseInt($('#fs').value) || 10, sheets: Math.max(1, Math.min(3, parseInt($('#fh').value) || 1)) });
      await db.put('folders', f);
      back();
    },
    del: async () => {
      const cards = await db.byFolder(f.id);
      if (await ask('Discipline verwijderen?', `Deze discipline en ${cards.length} kaart(en) worden definitief verwijderd.`, [['Annuleer', ''], ['Verwijderen', 'ok', 'pri']]) !== 'ok') return;
      for (const c of cards) { await db.del('cards', c.id); await delPhotos(c); }
      await db.del('folders', f.id);
      back();
    },
  };
};

// ---------- view: kaarten bij een discipline ----------
VIEWS.folder = async (p, cur) => {
  const f = await db.get('folders', p.id);
  if (!f) return back();
  const cards = (await db.byFolder(f.id)).sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
  bar(folderTitle(f), 'back', ib('trophy', 'comp', 'Competitie') + ib('doc', 'manual', 'Handmatig invoeren'), f.weapon);
  const yr = String(new Date().getFullYear());
  const all = (await db.all('cards')), folders = await db.all('folders');
  const discIds = new Set(folders.filter(x => x.disc === f.disc).map(x => x.id));
  const comp = competition(all.filter(c => discIds.has(c.folderId) && c.comp !== false && c.date.startsWith(yr)).map(c => ({ ...c, total: cardTotal(c) })), settings.need);
  const num = new Map(cards.slice().reverse().map((c, i) => [c.id, i + 1]));
  let html = '';
  if (cards.length) {
    html += `<div class="comp"><div class="top"><div><div class="mute">Competitie ${yr} · ${esc(f.disc)}</div>
      <div class="avg">${comp.counting.length ? nl(comp.avg) : '–'}</div></div>
      <div class="mute" style="text-align:right">${Math.min(comp.count, settings.need)}/${settings.need} kaarten<br>${comp.missing ? `nog ${comp.missing} nodig` : `drempel: &gt; ${comp.lowest}`}</div></div>
      <div class="bar"><i style="width:${Math.min(100, comp.count / settings.need * 100)}%"></i></div></div>`;
    if (cards.length > 1) html += `<div class="sec" style="padding-top:0">${trendSvg(cards.slice().reverse())}</div>`;
    html += cards.map(c => {
      const n = c.manual ? (c.manualShots?.length || f.shots) : c.shots.length;
      const counts = comp.ids.has(c.id);
      return `<div class="row p" data-act="card" data-id="${c.id}"><div class="txt">
        <div class="t1">Kaart ${num.get(c.id)} ${counts ? '<span class="badge acc" title="Telt mee voor de competitie">★</span>' : ''}</div>
        <div class="t2"><span class="badge">${n}</span>x̄ ${nl(n ? cardTotal(c) / n : 0)}${c.manual ? ' · handmatig' : ''}${c.shots?.some(s => s.doubt) ? ' · <span style="color:var(--acc)">twijfel</span>' : ''}</div>
        <div class="t3">${esc(c.notes || 'Geen notities')}</div></div>
        <div style="text-align:right"><div class="mute">${fdate(c.date)}</div><div class="num">${cardTotal(c)}</div></div></div>`;
    }).join('');
  } else html = `<div class="empty"><b>Nog geen kaarten</b>Tik op de camera om een schietkaart te fotograferen.<br>Fotografeer één schijf tegelijk, recht van voren en zo groot mogelijk, met de rand van de kaart zichtbaar.</div>`;
  view().innerHTML = html;
  fab('camera', 'scan', 'Kaart scannen');
  cur.handlers = {
    card: a => go('card', { id: a.dataset.id }),
    scan: () => scanMenu(f),
    comp: () => go('comp'),
    manual: () => manualEntry(f),
  };
};

function trendSvg(cards) {
  const W = 600, H = 150, pad = 26, vals = cards.map(cardTotal);
  const max = Math.max(...vals), min = Math.min(...vals), span = Math.max(1, max - min);
  const x = i => pad + (W - 2 * pad) * (cards.length === 1 ? 0.5 : i / (cards.length - 1));
  const y = v => H - pad - (H - 2 * pad) * (v - min) / span;
  const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Verloop van de kaartscores">
    <line x1="${pad}" x2="${W - pad}" y1="${y(max)}" y2="${y(max)}" stroke="#555" stroke-dasharray="4 4"/>
    <line x1="${pad}" x2="${W - pad}" y1="${y(min)}" y2="${y(min)}" stroke="#555" stroke-dasharray="4 4"/>
    <text x="2" y="${y(max) + 4}" fill="#aaa" font-size="13">${max}</text><text x="2" y="${y(min) + 4}" fill="#aaa" font-size="13">${min}</text>
    <polyline points="${pts}" fill="none" stroke="#f39200" stroke-width="3" vector-effect="non-scaling-stroke"/>
    ${vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="#f39200"/>`).join('')}</svg>`;
}

// ---------- view: één kaart ----------
VIEWS.card = async (p, cur) => {
  const c = await db.get('cards', p.id);
  if (!c) return back();
  const f = await db.get('folders', c.folderId);
  const t = tgt(c.target || f?.target);
  bar(`Kaart · ${fdate(c.date)}`, 'back', ib('del', 'del', 'Verwijderen'), f ? folderTitle(f) : '');
  const shots = c.shots || [];
  let html = '';
  const shs = sheetsOf(c);
  if (!c.manual) {
    if (shs.length > 1) html += `<div class="tools"><span class="seg">${shs.map((_, i) => `<button data-act="sh" data-i="${i}" class="${i ? '' : 'on'}">${sheetName(i, shs.length)}</button>`).join('')}</span></div>`;
    html += `<canvas class="tgt ro" id="cv"></canvas>`;
    const g = groupStats(shots);
    if (g) html += `<div class="stats"><div>Windage: ${g.mx < 0 ? '←' : '→'} ${nl(Math.abs(g.mx), 1)} mm</div><div>Gem. straal: ${nl(g.meanR, 1)} mm</div>
      <div>Elevation: ${g.my > 0 ? '↓' : '↑'} ${nl(Math.abs(g.my), 1)} mm</div><div>Max. spreiding: ${nl(g.es, 1)} mm</div></div>`;
    html += histHtml(shots.map(s => s.score), shots.filter(s => s.inner && s.score === 10).length);
  }
  const list = c.manual ? (c.manualShots || []) : shots.map(s => s.score).sort((a, b) => b - a);
  const dec = !c.manual && settings.decimals ? ` <span class="d">(${nl(shots.reduce((a, s) => a + (s.dec || 0), 0), 1)})</span>` : '';
  html += `<div class="sec"><div class="top" style="display:flex;justify-content:space-between;align-items:baseline">
    <div><div class="mute">Score</div><div class="avg" style="font-size:40px">${cardTotal(c)}${dec}</div></div>
    <div class="mute" style="text-align:right">${esc(f?.cal || '')}<br>${esc(t.name)}</div></div>
    ${list.length ? `<div style="margin-top:6px;word-spacing:6px">${list.join(' ')}</div>` : ''}
    ${c.manual ? '<p class="mute">Handmatig ingevoerde score.</p>' : ''}
    <label class="f"><input type="checkbox" id="cc" ${c.comp !== false ? 'checked' : ''}> Telt mee voor de interne competitie</label>
    <label class="f" for="cn">Notities</label><textarea class="f" id="cn" rows="2" placeholder="bijv. afgestempeld, baan 3">${esc(c.notes || '')}</textarea>
    ${!c.manual && shots.length ? `<div class="tools" style="margin-top:14px;background:none;padding:0;align-items:stretch"><span class="seg"><button data-act="vT" class="on">Schijf</button><button data-act="vP">Foto</button></span><button class="btn pri" data-act="ana">${ic('target')}Analyse &amp; advies</button></div>` : ''}
  </div>`;
  view().innerHTML = html;
  const save = async () => { c.comp = $('#cc').checked; c.notes = $('#cn').value.trim(); await db.put('cards', c); };
  $('#cc').onchange = save; $('#cn').onchange = save;
  const photos = [];
  let showPhoto = false, sheet = 0;
  const draw = () => {
    const cv = $('#cv'); if (!cv) return;
    const W = cv.clientWidth, H = Math.round(Math.min(t.kind === 'oval' ? W * 1.5 : W, Math.max(300, innerHeight * 0.58))), dpr = devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
    const photo = photos[sheet];
    drawScene(cv.getContext('2d'), W, H, fitView(t, W, H), { target: t, shots, sheet: shs.length > 1 ? sheet : null, cal: c.calMm || f?.calMm, photo, geom: shs[sheet]?.geom, showPhoto: showPhoto && photo, labels: false });
  };
  const loadPhoto = async () => {
    if (photos[sheet] !== undefined) return photos[sheet];
    const b = await db.get('photos', photoKey(c.id, sheet));
    return (photos[sheet] = b ? await createImageBitmap(b) : null);
  };
  if (!c.manual) { draw(); const ro = new ResizeObserver(draw); ro.observe($('#cv')); edCleanup = () => ro.disconnect(); }
  if (!c.manual) fab('edit', 'edit', 'Bewerken');
  cur.handlers = {
    edit: () => go('edit', { id: c.id }),
    ana: () => go('analyse', { id: c.id }),
    del: async () => {
      if (await ask('Kaart verwijderen?', 'Deze kaart wordt definitief verwijderd.', [['Annuleer', ''], ['Verwijderen', 'ok', 'pri']]) !== 'ok') return;
      await db.del('cards', c.id); await delPhotos(c); back();
    },
    sh: async a => {
      sheet = +a.dataset.i;
      a.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === a));
      if (showPhoto) await loadPhoto();
      draw();
    },
    vT: a => { showPhoto = false; a.classList.add('on'); a.nextElementSibling.classList.remove('on'); draw(); },
    vP: async a => {
      if (!await loadPhoto()) return toastMsg('Geen foto', 'Bij deze schijf is geen foto opgeslagen.');
      showPhoto = true; a.classList.add('on'); a.previousElementSibling.classList.remove('on'); draw();
    },
  };
};

function histHtml(scores, xs) {
  const cnt = k => scores.filter(s => s === k).length;
  const cols = [['X', xs], ...Array.from({ length: 10 }, (_, i) => [String(10 - i), cnt(10 - i)])];
  const max = Math.max(1, ...cols.map(c => c[1]));
  return `<div class="hist">${cols.map(([l, n]) => `<div><i style="height:${Math.round(n / max * 54)}px"></i><b>${n || '–'}</b>${l}</div>`).join('')}</div>`;
}

// ---------- scannen ----------
let pendingScan = null; // {canvas, res, folderId}
function pickFile(src) {
  return new Promise(res => {
    const inp = $(src === 'gal' ? '#gal' : '#cam');
    inp.value = '';
    inp.onchange = () => res(inp.files[0] || null);
    inp.click();
  });
}

async function scanMenu(f) {
  const v = await choose('Kaart toevoegen', [
    { label: 'Foto maken', sub: 'Camera openen', value: 'cam' },
    { label: 'Foto uit galerij', sub: 'Bestaande foto kiezen', value: 'gal' },
    { label: 'Handmatig invoeren', sub: 'Alleen de score, zonder foto', value: 'man' },
  ]);
  if (v === 'man') return manualEntry(f);
  if (v) startScan(f, v);
}

async function startScan(folder, src) {
  if (!src) {
    src = await choose('Kaart scannen', [{ label: 'Foto maken', value: 'cam' }, { label: 'Foto uit galerij', value: 'gal' }]);
    if (!src) return;
  }
  const file = await pickFile(src);
  if (!file) return;
  const pg = progress('Kaart analyseren');
  try {
    const { canvas, img } = await loadImage(file);
    const tl = targets();
    const prefer = folder ? [folder.target] : [...new Set((await db.all('folders')).map(f => f.target))];
    const used = { cal: folder?.calMm || 5.6, per: folder ? perSheet(folder) : 10 };
    let res = await analyze(img, { targets: tl, calMm: used.cal, perSheet: used.per, prefer }, pg.set);
    pg.close();
    if (!res.ok) {
      const r = await ask('Kaart niet herkend', esc(res.error) + '<br><br>Je kunt de schoten ook zelf op een lege schijf plaatsen.', [['Annuleer', ''], ['Zelf plaatsen', 'man', 'pri']]);
      if (r !== 'man') return;
      folder = folder || await pickFolder(null);
      if (!folder) return;
      pendingScan = { canvas: null, res: { sheets: [{ geom: null, canvas: null }], shots: [], target: folder.target }, folderId: folder.id };
      return go('edit', { scan: true });
    }
    // kaarttype controleren
    let tid = res.target;
    const name = id => tgt(id).name;
    if (folder && tid !== folder.target) {
      const v = await choose('Welke kaart is dit?', [
        { label: name(folder.target), sub: 'Kaart van deze discipline', value: folder.target, sel: true },
        { label: name(tid), sub: 'Herkend op de foto', value: tid },
      ], `<p class="mute">De herkende kaart wijkt af van de kaart die bij deze discipline hoort.</p>`);
      if (!v) return;
      tid = v;
    } else if (!folder && !res.targetConfident) {
      const v = await choose('Welke kaart is dit?', res.ranking.slice(0, 4).map((r, i) => ({ label: name(r.id), sub: i === 0 ? 'Meest waarschijnlijk' : '', value: r.id, sel: i === 0 })),
        `<p class="mute">De kaart is niet met zekerheid herkend.</p>`);
      if (!v) return;
      tid = v;
    }
    if (!folder) { folder = await pickFolder(tid); if (!folder) return; }
    // opnieuw analyseren met juiste kaart/kaliber als dat afwijkt
    if (tid !== res.target || folder.calMm !== used.cal || perSheet(folder) !== used.per) {
      const pg2 = progress('Kaart analyseren');
      const r2 = await analyze(img, { targets: tl, forceTarget: tid, calMm: folder.calMm, perSheet: perSheet(folder) }, pg2.set);
      pg2.close();
      if (r2.ok) res = r2;
    }
    pendingScan = { canvas, res: { ...res, target: tid }, folderId: folder.id };
    await db.put('kv', folder.id, 'lastFolder');
    if (res.dropped > 0) await toastMsg('Meer gaten gevonden dan toegestaan', `Er zijn ${res.dropped} mogelijke gat(en) buiten de ${perSheet(folder)} toegestane schoten per kaart weggelaten (de minst zekere). Controleer de kaart en voeg zo nodig zelf een schot toe.`);
    go('edit', { scan: true });
  } catch (err) {
    pg.close();
    console.error(err);
    toastMsg('Er ging iets mis', esc(err.message || err));
  }
}

async function pickFolder(tid) {
  const folders = (await db.all('folders'));
  const last = await db.get('kv', 'lastFolder');
  let cands = tid ? folders.filter(f => f.target === tid) : folders;
  if (cands.length === 1) return cands[0];
  if (!cands.length) cands = folders;
  const v = await choose(tid ? `Discipline voor ${tgt(tid).name}` : 'Kies discipline', [
    ...cands.map(f => ({ label: folderTitle(f), sub: [f.weapon, f.cal].filter(Boolean).join(' · '), value: f.id, sel: f.id === last })),
    { label: '+ Nieuwe discipline', sub: 'Discipline toevoegen', value: '_new' },
  ]);
  if (!v) return null;
  if (v === '_new') {
    const ds = DISCIPLINES.filter(d => d.target === tid);
    let d = ds[0] || DISCIPLINES[0];
    if (ds.length > 1) {
      const a = await choose('Welke discipline?', ds.map((x, i) => ({ label: `${x.name} (${x.abbr})`, sub: DISC_GROUPS[x.g], value: x.abbr, sel: !i })));
      if (!a) return null;
      d = discOf(a);
    }
    const cal = CALIBERS.find(c => c.label === d.cal) || CALIBERS[0];
    const nf = { id: uid(), disc: d.abbr, weapon: '', cal: cal.label, calMm: cal.mm, target: tid || d.target, shots: d.shots || 10, sheets: d.sheets || 1, created: Date.now() };
    await db.put('folders', nf);
    await toastMsg('Discipline aangemaakt', `Nieuwe discipline: <b>${esc(folderTitle(nf))}</b>. Je kunt discipline, wapen en kaliber later aanpassen via de ⓘ-knop.`);
    return nf;
  }
  return folders.find(f => f.id === v);
}

async function manualEntry(f) {
  const m = modal(`<h3>Score handmatig invoeren</h3>
    <label class="f" for="md">Datum</label><input class="f" id="md" type="date" value="${today()}">
    <label class="f" for="ms">Schoten (optioneel, bijv. 10 9 9 8 …)</label><input class="f" id="ms" inputmode="numeric" placeholder="10 9 9 8 8 7 …">
    <label class="f" for="mt">Totaalscore</label><input class="f" id="mt" type="number" inputmode="numeric" min="0" max="1000">
    <div class="acts"><button class="btn" data-v="">Annuleer</button><button class="btn pri" id="mok">Opslaan</button></div>`);
  $('#ms', m.el).oninput = () => {
    const s = $('#ms', m.el).value.match(/\d+/g)?.map(Number) || [];
    if (s.length) $('#mt', m.el).value = s.reduce((a, b) => a + b, 0);
  };
  $('#mok', m.el).onclick = async () => {
    const total = parseInt($('#mt', m.el).value);
    if (isNaN(total)) { $('#mt', m.el).focus(); return; }
    const ms = $('#ms', m.el).value.match(/\d+/g)?.map(Number) || [];
    await db.put('cards', { id: uid(), folderId: f.id, date: $('#md', m.el).value || today(), manual: true, manualShots: ms, shots: [], total, comp: true, notes: '', created: Date.now(), target: f.target, calMm: f.calMm });
    m.close('ok');
    render();
  };
}

// ---------- editor ----------
let edCleanup = null;
VIEWS.edit = async (p, cur) => {
  let card, folder;
  // sheets: [{geom, photo, fresh}] — fresh = foto nog niet opgeslagen
  let sheets = [];
  if (p.scan) {
    if (!pendingScan) return back();
    folder = await db.get('folders', pendingScan.folderId);
    const r = pendingScan.res;
    card = { id: uid(), folderId: folder.id, date: today(), shots: r.shots.map(s => ({ x: s.x, y: s.y, sh: s.sh || 0, doubt: s.doubt, src: 'auto' })), target: r.target, calMm: folder.calMm, comp: true, notes: '', created: Date.now() };
    sheets = (r.sheets || [{ geom: r.geom }]).map(x => ({ geom: x.geom || null, photo: x.geom ? (x.canvas || pendingScan.canvas) : null, fresh: !!x.geom }));
  } else {
    card = structuredClone(await db.get('cards', p.id));
    folder = await db.get('folders', card.folderId);
    sheets = await Promise.all(sheetsOf(card).map(async (x, i) => {
      const b = await db.get('photos', photoKey(card.id, i));
      return { geom: x.geom || null, photo: b ? await createImageBitmap(b) : null, fresh: false };
    }));
  }
  const t = tgt(card.target || folder.target), cal = card.calMm || folder.calMm, expected = folder.shots || 10, per = perSheet(folder), multi = nSheets(folder) > 1;
  const ed = { shots: card.shots, sheet: 0, sel: -1, add: false, undo: [], showPhoto: !!(sheets[0]?.photo && sheets[0]?.geom), dirty: !!p.scan, view: null, W: 0, H: 0, drag: null, loupe: null };
  const SH = () => sheets[ed.sheet] || {};
  const onSheet = s => !multi || (s.sh || 0) === ed.sheet;
  bar(p.scan ? 'Nieuwe kaart' : 'Kaart bewerken', 'close', ib('check', 'save', 'Opslaan'), folderTitle(folder));
  cur.guard = async () => !ed.dirty || (await ask('Wijzigingen weggooien?', 'De kaart is nog niet opgeslagen.', [['Blijven', ''], ['Weggooien', 'ok', 'pri']])) === 'ok';

  view().innerHTML = `${multi ? '<div class="tools" id="shtabs"></div>' : ''}<div class="tools">
      <span class="seg" id="pseg"><button data-act="vP" class="${ed.showPhoto ? 'on' : ''}">Foto</button><button data-act="vT" class="${ed.showPhoto ? '' : 'on'}">Schijf</button></span>
      <button class="btn" data-act="ringen" id="bring">Ringen</button>
      <button class="btn" data-act="addm" id="badd">${ic('plus')}Schot</button>
      <button class="btn red" data-act="delshot" id="bdel" hidden>${ic('del')}Wis</button>
      <button class="ib" data-act="undo" aria-label="Ongedaan maken">${ic('undo')}</button>
      <button class="ib" data-act="fit" aria-label="Hele kaart">${ic('fit')}</button>
    </div>
    <canvas class="tgt" id="cv"></canvas>
    <div id="dbox"></div>
    <div class="sec" id="alg" hidden><b>Ringen uitlijnen</b>
      <p class="mute">De groene ringen zijn de ringen zoals de app telt (magenta = 10). Schuif tot ze over de gedrukte ringen van de foto liggen. De schoten blijven op hun gat staan en de score wordt opnieuw geteld.</p>
      <label class="f">Maat: <output id="o_s">0</output>%</label><input class="f" type="range" id="al_s" min="-6" max="6" step="0.1" value="0">
      <label class="f">Horizontaal: <output id="o_x">0</output> mm</label><input class="f" type="range" id="al_x" min="-8" max="8" step="0.1" value="0">
      <label class="f">Verticaal: <output id="o_y">0</output> mm</label><input class="f" type="range" id="al_y" min="-8" max="8" step="0.1" value="0">
      <button class="btn" data-act="alreset">Terug naar automatisch</button></div>
    <div class="scoreline" id="sl"></div>
    <div class="sec"><div class="grid2"><div><label class="f" for="edd">Datum</label><input class="f" type="date" id="edd" value="${card.date}"></div>
      <div><label class="f" for="edt">Kaart</label><select class="f" id="edt">${targets().map(x => `<option value="${x.id}" ${x.id === t.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div></div>
      <label class="f"><input type="checkbox" id="edc" ${card.comp !== false ? 'checked' : ''}> Telt mee voor de interne competitie</label>
      <label class="f" for="edn">Notities</label><textarea class="f" id="edn" rows="2">${esc(card.notes || '')}</textarea>
      <p class="mute">Tik op een schot om het te selecteren en sleep het naar de juiste plek. Met twee vingers zoom je in. Oranje = twijfel.</p></div>`;
  const cv = $('#cv'), ctx = cv.getContext('2d');
  let T = t;
  $('#edt').onchange = () => { T = tgt($('#edt').value); ed.view = null; ed.dirty = true; rescore(); layout(); };
  ['#edd', '#edc', '#edn'].forEach(s => $(s).addEventListener('change', () => { ed.dirty = true; }));

  const rescore = () => { ed.shots.forEach(s => Object.assign(s, scoreShot(T, s.x, s.y, cal))); };
  rescore();

  function layout() {
    const W = cv.clientWidth, H = Math.round(Math.min(T.kind === 'oval' ? W * 1.5 : W, Math.max(280, innerHeight * 0.52))), dpr = devicePixelRatio || 1;
    cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr;
    if (!ed.view || ed.W !== W || ed.H !== H) ed.view = fitView(T, W, H);
    ed.W = W; ed.H = H;
    draw();
  }
  function draw() {
    if (!(SH().photo && SH().geom)) ed.showPhoto = false;
    $('#pseg').hidden = !(SH().photo && SH().geom);
    const canAlign = !!(SH().photo && SH().geom && !SH().geom.multi && T.kind !== 'oval');
    $('#bring').hidden = !canAlign; $('#bring').classList.toggle('on', !!ed.rings);
    $('#alg').hidden = !(canAlign && ed.rings);
    if (!$('#alg').hidden) { const al = SH().al || { s: 0, x: 0, y: 0 }; for (const k of ['s', 'x', 'y']) { $('#al_' + k).value = al[k]; $('#o_' + k).textContent = nl(al[k], 1); } }
    $('[data-act=vP]').classList.toggle('on', ed.showPhoto); $('[data-act=vT]').classList.toggle('on', !ed.showPhoto);
    if (multi) $('#shtabs').innerHTML = `<span class="seg">${sheets.map((_, i) => `<button data-act="sheet" data-i="${i}" class="${i === ed.sheet ? 'on' : ''}">${sheetName(i, nSheets(folder))} <small>(${ed.shots.filter(s => (s.sh || 0) === i).length})</small></button>`).join('')}</span>
      ${sheets.length < nSheets(folder) ? `<button class="btn" data-act="addsheet">${ic('camera')}${sheetName(sheets.length, nSheets(folder))} scannen</button>` : ''}`;
    drawScene(ctx, ed.W, ed.H, ed.view, { target: T, shots: ed.shots, sheet: multi ? ed.sheet : null, photo: SH().photo, geom: SH().geom, showPhoto: ed.showPhoto, rings: ed.rings && ed.showPhoto, selected: ed.sel, cal, labels: true, mono: false, mpi: false });
    if (ed.drag && ed.drag.moved) drawLoupe();
    updatePanel();
  }
  function drawLoupe() {
    const s = ed.shots[ed.drag.i]; if (!s) return;
    const r = Math.min(80, ed.W * 0.2), sx = ed.view.ox + s.x * ed.view.s;
    const lx = sx < ed.W / 2 ? ed.W - r - 10 : r + 10, ly = r + 10, z = 3;
    const v2 = { s: ed.view.s * z, ox: lx - s.x * ed.view.s * z, oy: ly - s.y * ed.view.s * z };
    ctx.save();
    ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.clip();
    drawScene(ctx, ed.W, ed.H, v2, { target: T, shots: [s], photo: SH().photo, geom: SH().geom, showPhoto: ed.showPhoto, cal, mpi: false });
    ctx.restore();
    const dpr = cv.width / ed.W; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(lx - 10, ly); ctx.lineTo(lx + 10, ly); ctx.moveTo(lx, ly - 10); ctx.lineTo(lx, ly + 10); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.stroke();
  }
  function updatePanel() {
    const sc = ed.shots.map(s => s.score), tot = shotsTotal(ed.shots, folder), over = overSheets(ed.shots, folder);
    const dec = settings.decimals ? ` <span class="d">(${nl(ed.shots.reduce((a, s) => a + s.dec, 0), 1)})</span>` : '';
    const si = ed.sel >= 0 && ed.shots[ed.sel] ? `<div class="mute">Schot ${ed.sel + 1}: <b style="color:#fff">${ed.shots[ed.sel].score}</b> · ${nl(ed.shots[ed.sel].dist ?? 0, 1)} mm van het midden · de rand van het gat (${nl(cal, 2)} mm) telt</div>` : '';
    $('#sl').innerHTML = `Score: <b>${tot}</b>${dec} · ${ed.shots.length}/${expected} schoten${si}<div class="shots">${sc.slice().sort((a, b) => b - a).join(' ') || '–'}</div>`;
    $('#bdel').hidden = ed.sel < 0;
    $('#badd').classList.toggle('on', ed.add);
    const doubts = ed.shots.map((s, i) => [s, i]).filter(([s]) => s.doubt);
    let h = '';
    if (ed.sel >= 0 && ed.shots[ed.sel]?.doubt) {
      const s = ed.shots[ed.sel];
      h = `<div class="doubt"><div class="t"><b>Twijfel bij schot ${ed.sel + 1}</b> (${s.score}): ${esc(s.doubt)}.<br>Sleep het schot naar het midden van het gat, of bevestig.</div>
        <button class="btn pri" data-act="okshot">${ic('check')}Klopt</button><button class="btn red" data-act="delshot">Geen schot</button></div>`;
    } else if (doubts.length) {
      h = `<div class="doubt"><div class="t"><b>${doubts.length} twijfelgeval${doubts.length > 1 ? 'len' : ''}</b> — controleer de oranje schoten.</div><button class="btn pri" data-act="nextdoubt">Controleren</button></div>`;
    } else if (over.length) {
      h = `<div class="note err">${over.map(([i, k]) => `${sheetName(i, nSheets(folder))} heeft ${k} treffers; er mogen er ${per} zijn. De ${k - per} hoogste ${k - per === 1 ? 'telt' : 'tellen'} niet mee.`).join('<br>')} Is een treffer onterecht? Selecteer hem en tik op <b>Wis</b>.</div>`;
    } else if (multi && sheets.length < nSheets(folder) && ed.shots.length < expected) {
      h = `<div class="note">Deze discipline wordt op ${nSheets(folder)} kaarten geschoten (${per} schoten per kaart). Tik op <b>${sheetName(sheets.length, nSheets(folder))} scannen</b> voor de volgende kaart.</div>`;
    } else if (ed.shots.length !== expected) {
      h = `<div class="note ${ed.shots.length < expected ? '' : 'err'}">${ed.shots.length < expected
        ? `Er zijn ${ed.shots.length} van ${expected} schoten gevonden. Tik op <b>+ Schot</b> en daarna op het gat om een schot toe te voegen.`
        : `Er zijn ${ed.shots.length} schoten, verwacht ${expected}. Selecteer een onterecht schot en tik op <b>Wis</b>.`}</div>`;
    }
    if (over.length && !h.includes('mogen er')) h += `<div class="note err">${over.map(([i, k]) => `${sheetName(i, nSheets(folder))}: ${k} treffers, toegestaan ${per}.`).join(' ')} De hoogste overtollige treffers tellen niet mee.</div>`;
    $('#dbox').innerHTML = h;
  }
  const focusShot = i => {
    const s = ed.shots[i], fit = fitView(T, ed.W, ed.H);
    if (multi) ed.sheet = s.sh || 0;
    const z = Math.max(ed.view.s, Math.min(fit.s * 6, (Math.min(ed.W, ed.H) / (cal * 10))));
    ed.view = { s: z, ox: ed.W / 2 - s.x * z, oy: ed.H / 2 - s.y * z };
    ed.sel = i; draw();
  };
  const pushUndo = () => { ed.undo.push(JSON.stringify(ed.shots)); if (ed.undo.length > 50) ed.undo.shift(); ed.dirty = true; };

  // aanraken: selecteren, slepen, toevoegen, pannen, pinch-zoom
  const pts = new Map();
  let gest = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const toMM = q => ({ x: (q.x - ed.view.ox) / ed.view.s, y: (q.y - ed.view.oy) / ed.view.s });
  const hit = q => {
    const m = toMM(q), rad = Math.max(cal / 2 * 1.2, 22 / ed.view.s);
    let bi = -1, bd = Infinity;
    ed.shots.forEach((s, i) => { if (!onSheet(s)) return; const d = Math.hypot(s.x - m.x, s.y - m.y); if (d < rad && d < bd) { bd = d; bi = i; } });
    return bi;
  };
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    const q = pos(e); pts.set(e.pointerId, q);
    if (pts.size === 2) {
      if (gest?.type === 'drag' && gest.moved) { ed.shots = JSON.parse(ed.undo.pop()); }
      ed.drag = null;
      const [a, b] = [...pts.values()];
      gest = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), s0: ed.view.s, m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, o0: { ...ed.view } };
      draw(); return;
    }
    if (pts.size > 2) return;
    const h = hit(q);
    if (h >= 0) {
      pushUndo(); ed.sel = h;
      const m = toMM(q);
      gest = { type: 'drag', i: h, dx: ed.shots[h].x - m.x, dy: ed.shots[h].y - m.y, q0: q, moved: false };
      ed.drag = gest;
    } else if (ed.add) {
      pushUndo();
      const m = toMM(q);
      ed.shots.push({ x: m.x, y: m.y, sh: multi ? ed.sheet : 0, doubt: '', src: 'manual', ...scoreShot(T, m.x, m.y, cal) });
      ed.sel = ed.shots.length - 1; ed.add = false;
      gest = { type: 'drag', i: ed.sel, dx: 0, dy: 0, q0: q, moved: true, added: true };
      ed.drag = gest;
    } else gest = { type: 'pan', q0: q, o0: { ...ed.view }, moved: false, cx0: e.clientX, cy0: e.clientY, ly: e.clientY };
    draw();
  });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !gest) return;
    const q = pos(e); pts.set(e.pointerId, q);
    if (gest.type === 'pinch' && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const s = Math.min(gest.s0 * 40, Math.max(fitView(T, ed.W, ed.H).s * 0.8, gest.s0 * d / gest.d0));
      const mx = (gest.m0.x - gest.o0.ox) / gest.s0, my = (gest.m0.y - gest.o0.oy) / gest.s0;
      ed.view = { s, ox: m.x - mx * s, oy: m.y - my * s };
      draw();
    } else if (gest.type === 'drag') {
      if (!gest.moved && Math.hypot(q.x - gest.q0.x, q.y - gest.q0.y) < 4) return;
      gest.moved = true;
      const m = toMM(q), s = ed.shots[gest.i];
      s.x = m.x + gest.dx; s.y = m.y + gest.dy; s.doubt = ''; s.src = 'manual';
      Object.assign(s, scoreShot(T, s.x, s.y, cal));
      draw();
    } else if (gest.type === 'pan') {
      if (!gest.moved && Math.hypot(e.clientX - gest.cx0, e.clientY - gest.cy0) < 6) return;
      gest.moved = true;
      if (ed.view.s <= fitView(T, ed.W, ed.H).s * 1.08) { // niet ingezoomd: pagina scrollen
        window.scrollBy(0, gest.ly - e.clientY); gest.ly = e.clientY;
      } else {
        ed.view = { s: ed.view.s, ox: gest.o0.ox + q.x - gest.q0.x, oy: gest.o0.oy + q.y - gest.q0.y };
        draw();
      }
    }
  });
  const up = e => {
    pts.delete(e.pointerId);
    if (!gest) return;
    if (gest.type === 'drag' && !gest.moved && !gest.added) ed.undo.pop();
    if (gest.type === 'pan' && !gest.moved) ed.sel = -1;
    if (gest.type === 'pinch' && pts.size) { gest = null; return; }
    gest = null; ed.drag = null; draw();
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const q = pos(e), f = Math.exp(-e.deltaY * 0.0015), s = ed.view.s * f;
    ed.view = { s, ox: q.x - (q.x - ed.view.ox) * f, oy: q.y - (q.y - ed.view.oy) * f };
    draw();
  }, { passive: false });

  // ringen uitlijnen: geometrie van de schijf verschuiven/schalen; schoten blijven op hun pixel staan
  const gPx = (g, u, v) => { const [a, b, c] = g.M, d = a * c - b * b; return [g.cx + (c * u - b * v) / d, g.cy + (-b * u + a * v) / d]; };
  const gU = (g, x, y) => { const dx = x - g.cx, dy = y - g.cy; return [g.M[0] * dx + g.M[1] * dy, g.M[1] * dx + g.M[2] * dy]; };
  function realign(sv, xv, yv, reset) {
    const sh = SH(), g = sh.geom; if (!g) return;
    const plain = o => ({ cx: o.cx, cy: o.cy, M: [...o.M], U: o.U });
    if (!sh.g0) sh.g0 = plain(g);
    const g0 = sh.g0, U = g.U || unitMm(T);
    if (reset) { sv = 0; xv = 0; yv = 0; }
    const sc = 1 + sv / 100, [a, b, c] = g0.M, d = a * c - b * b;
    const ng = { ...plain(g0), M: g0.M.map(v => v / sc) };
    ng.cx = g0.cx + ((c * xv - b * yv) / d) / U; ng.cy = g0.cy + ((-b * xv + a * yv) / d) / U;
    for (const s of ed.shots) if ((s.sh || 0) === (multi ? ed.sheet : 0)) { const [px, py] = gPx(g, s.x / U, s.y / U), [u, v] = gU(ng, px, py); s.x = u * U; s.y = v * U; }
    sh.geom = ng; sh.al = { s: sv, x: xv, y: yv };
    rescore(); ed.dirty = true; draw();
  }
  $('#alg').addEventListener('input', e => { if (!e.target.id?.startsWith('al_')) return; realign(+$('#al_s').value, +$('#al_x').value, +$('#al_y').value); });
  layout();
  const ro = new ResizeObserver(() => layout());
  ro.observe(cv);
  edCleanup = () => ro.disconnect();
  if (ed.shots.some(s => s.doubt) && p.scan) setTimeout(() => updatePanel(), 0);

  cur.handlers = {
    ringen: () => { ed.rings = !ed.rings; if (ed.rings) ed.showPhoto = true; draw(); },
    alreset: () => { const sh = SH(); if (sh.g0) realign(0, 0, 0, true); },
    vP: () => { ed.showPhoto = true; draw(); },
    vT: () => { ed.showPhoto = false; draw(); },
    sheet: a => { ed.sheet = +a.dataset.i; ed.sel = -1; ed.showPhoto = !!(SH().photo && SH().geom); ed.view = fitView(T, ed.W, ed.H); draw(); },
    addsheet: async () => {
      const src = await choose(`${sheetName(sheets.length, nSheets(folder))} scannen`, [{ label: 'Foto maken', value: 'cam' }, { label: 'Foto uit galerij', value: 'gal' }, { label: 'Zelf plaatsen', sub: 'Lege schijf, schoten zelf aantikken', value: 'man' }]);
      if (!src) return;
      const idx = sheets.length;
      if (src === 'man') { sheets.push({ geom: null, photo: null, fresh: false }); }
      else {
        const file = await pickFile(src);
        if (!file) return;
        const pg = progress('Schijf analyseren');
        try {
          const { canvas, img } = await loadImage(file);
          const res = await analyze(img, { targets: targets(), forceTarget: T.id, calMm: cal, perSheet: per }, pg.set);
          pg.close();
          if (!res.ok) {
            if (await ask('Schijf niet herkend', esc(res.error) + '<br><br>Je kunt de schoten ook zelf plaatsen.', [['Annuleer', ''], ['Zelf plaatsen', 'man', 'pri']]) !== 'man') return;
            sheets.push({ geom: null, photo: null, fresh: false });
          } else {
            pushUndo();
            res.sheets.forEach((x, j) => sheets.push({ geom: x.geom, photo: x.canvas || canvas, fresh: true }));
            res.shots.forEach(x => ed.shots.push({ x: x.x, y: x.y, sh: idx + (x.sh || 0), doubt: x.doubt, src: 'auto', ...scoreShot(T, x.x, x.y, cal) }));
          }
        } catch (err) { pg.close(); console.error(err); return toastMsg('Er ging iets mis', esc(err.message || err)); }
      }
      while (sheets.length > 3) sheets.pop();
      ed.dirty = true; ed.sheet = idx; ed.sel = -1; ed.showPhoto = !!(SH().photo && SH().geom); ed.view = fitView(T, ed.W, ed.H); draw();
    },
    addm: () => { ed.add = !ed.add; ed.sel = -1; draw(); },
    delshot: () => { if (ed.sel < 0) return; pushUndo(); ed.shots.splice(ed.sel, 1); ed.sel = -1; draw(); },
    okshot: () => { if (ed.sel < 0) return; pushUndo(); ed.shots[ed.sel].doubt = ''; const n = ed.shots.findIndex(s => s.doubt); if (n >= 0) focusShot(n); else { ed.sel = -1; ed.view = fitView(T, ed.W, ed.H); draw(); } },
    nextdoubt: () => { const n = ed.shots.findIndex(s => s.doubt); if (n >= 0) focusShot(n); },
    undo: () => { if (!ed.undo.length) return; ed.shots = JSON.parse(ed.undo.pop()); ed.sel = -1; draw(); },
    fit: () => { ed.view = fitView(T, ed.W, ed.H); draw(); },
    save: async () => {
      const doubts = ed.shots.filter(s => s.doubt).length;
      const warn = [];
      if (doubts) warn.push(`${doubts} schot(en) met twijfel zijn nog niet gecontroleerd.`);
      if (ed.shots.length !== expected) warn.push(`De kaart heeft ${ed.shots.length} schoten, verwacht ${expected}.`);
      if (warn.length && await ask('Toch opslaan?', warn.join('<br>'), [['Terug', ''], ['Opslaan', 'ok', 'pri']]) !== 'ok') return;
      Object.assign(card, {
        shots: ed.shots.map(({ x, y, sh, doubt, src }) => ({ x, y, sh: sh || 0, doubt, src, ...scoreShot(T, x, y, cal) })),
        target: T.id, date: $('#edd').value || today(), comp: $('#edc').checked, notes: $('#edn').value.trim(), calMm: cal,
        sheets: sheets.map(x => ({ geom: x.geom })), geom: sheets[0]?.geom || null,
      });
      card.total = shotsTotal(card.shots, folder);
      await db.put('cards', card);
      for (let i = 0; i < sheets.length; i++) {
        const x = sheets[i];
        if (!x.fresh || !x.photo?.toBlob) continue;
        const blob = await new Promise(r => x.photo.toBlob(r, 'image/jpeg', 0.85));
        if (blob) await db.put('photos', blob, photoKey(card.id, i));
        x.fresh = false;
      }
      pendingScan = null;
      ed.dirty = false;
      cur.guard = null;
      if (p.scan) {
        // na opslaan: kaartdetail tonen, terug gaat naar de discipline
        stack.pop();
        const top = stack[stack.length - 1];
        if (!(top?.view === 'folder' && top.params.id === card.folderId)) { stack.push({ view: 'folder', params: { id: card.folderId } }); history.pushState({ d: stack.length }, ''); }
        stack.push({ view: 'card', params: { id: card.id } });
        render();
      } else back();
    },
  };
};

// ---------- competitie ----------
VIEWS.comp = async (p, cur) => {
  bar('Competitie', stack.length > 1 ? 'back' : 'menu');
  const { folders, cards } = await loadAll();
  const fmap = new Map(folders.map(f => [f.id, f]));
  const years = [...new Set(cards.map(c => c.date.slice(0, 4)).concat(String(new Date().getFullYear())))].sort().reverse();
  const yr = p.year || years[0];
  const groups = new Map();
  for (const c of cards) {
    const f = fmap.get(c.folderId);
    if (!f || c.comp === false || !c.date.startsWith(yr)) continue;
    if (!groups.has(f.disc)) groups.set(f.disc, []);
    groups.get(f.disc).push({ ...c, total: cardTotal(c), folder: f });
  }
  const need = settings.need;
  let html = `<div class="yr">${years.map(y => `<button class="btn ${y === yr ? 'on' : ''}" data-act="yr" data-y="${y}">${y}</button>`).join('')}</div>`;
  if (!groups.size) html += `<div class="empty"><b>Nog geen competitiekaarten in ${yr}</b>Scan kaarten bij een discipline; ze tellen automatisch mee voor die discipline.</div>`;
  for (const [disc, list] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
    const r = competition(list, need);
    const byDate = list.slice().sort((a, b) => a.date.localeCompare(b.date));
    html += `<div class="comp"><div class="top"><div><div style="font-size:18px">${esc(discOf(disc).name)}</div><div class="mute">${esc(disc)} · ${list.length} kaart${list.length === 1 ? '' : 'en'} ingeleverd</div></div>
      <div style="text-align:right"><div class="avg">${nl(r.avg)}</div><div class="mute">gemiddelde</div></div></div>
      <div class="bar"><i style="width:${Math.min(100, list.length / need * 100)}%"></i></div>
      <div class="mute">${r.missing ? `Nog <b style="color:var(--ink)">${r.missing}</b> kaart${r.missing === 1 ? '' : 'en'} nodig voor ${need}.` : `De ${need} beste kaarten tellen. Een nieuwe kaart verbetert je gemiddelde als hij hoger is dan <b style="color:var(--ink)">${r.lowest}</b>.`}
      ${!r.missing ? ` Elk punt boven ${r.lowest} levert ${nl(1 / need, 3)} op je gemiddelde.` : ''}</div>
      <div class="chips">${byDate.map(c => `<span class="${r.ids.has(c.id) ? '' : 'out'}" title="${fdate(c.date)}">${c.total}</span>`).join('')}</div>
      <div style="margin-top:10px"><button class="btn" data-act="heat" data-d="${esc(disc)}" data-y="${yr}">${ic('target')}Analyse discipline &amp; heatmap</button></div>
      <div class="mute" style="margin-top:8px;font-size:14px">Totaal telling: ${r.sum} punten · beste ${Math.max(...list.map(c => c.total))} · in volgorde van datum; doorgestreept telt niet mee.</div></div>`;
  }
  view().innerHTML = html;
  cur.handlers = { yr: a => go('comp', { year: a.dataset.y }, true), heat: a => go('heat', { disc: a.dataset.d, year: a.dataset.y }) };
};

// ---------- schijven ----------
const targetInfo = t => t.kind === 'oval'
  ? `Ovale zones op zwart vlak ${t.w}×${t.h} mm · 10-zone ${2 * t.r0}×${2 * (t.r0 + t.c0)} mm`
  : `10: Ø${nl(t.d[0], 1)} · ${t.d.length > 1 ? `${lowRing(t)}: Ø${nl(t.d[t.d.length - 1], 1)} mm` : ''}${t.black ? ` · zwart Ø${nl(t.black, 1)} mm` : ''}`;
VIEWS.targets = async (p, cur) => {
  bar('Schijven', 'menu');
  view().innerHTML = targets().map(t => `<div class="row" data-act="edit" data-id="${t.id}"><img class="thumb" alt="" src="${targetThumb(t)}">
    <div class="txt"><div class="t1">${esc(t.name)}</div><div class="t3">${targetInfo(t)}</div></div></div>`).join('')
    + `<div class="sec"><p class="mute">De maten komen uit het KNSA wedstrijdreglement. De app herkent een ronde kaart aan de verhouding tussen het zwarte richtvlak en de ringen, en een Militair Pistool- of Service Pistol-kaart aan de vorm van het zwarte vlak. Klopt een maat niet met jullie kaart, meet hem dan op en pas hem aan.</p></div>`;
  fab('plus', 'new', 'Schijf toevoegen');
  cur.handlers = { edit: a => go('targetEdit', { id: a.dataset.id }), new: () => go('targetEdit', {}) };
};

VIEWS.targetEdit = async (p, cur) => {
  const base = p.id ? tgt(p.id) : { id: 'c' + uid(), name: 'Eigen schijf', kind: 'round', d: [50, 100, 150, 200, 250, 300, 350, 400, 450, 500], black: 200, inner: 0, custom: true };
  const isStd = TARGETS.some(t => t.id === base.id), oval = base.kind === 'oval';
  bar(base.name, 'back', ib('check', 'save', 'Opslaan'));
  const fld = (k, l, st = '0.1') => `<div><label class="f" for="t_${k}">${l}</label><input class="f" id="t_${k}" type="number" step="${st}" value="${base[k] ?? 0}"></div>`;
  view().innerHTML = `<div class="sec"><canvas class="tgt" id="cv" style="max-width:320px;margin:0 auto"></canvas>
    <label class="f" for="t_name">Naam</label><input class="f" id="t_name" value="${esc(base.name)}">
    ${oval ? `<div class="grid2">${fld('w', 'Breedte zwart vlak (mm)')}${fld('h', 'Hoogte zwart vlak (mm)')}${fld('r0', 'Halve breedte 10-zone (mm)')}${fld('c0', 'Recht stuk 10-zone, half (mm)')}</div>
      <p class="mute">Elke volgende zone is even veel groter: zone 9 heeft 2× deze maten, zone 6 heeft 5×.</p>`
    : `<label class="f" for="t_d">Ringdiameters van 10 naar buiten (mm)</label><input class="f" id="t_d" value="${base.d.join(' ')}">
      <div class="grid2">${fld('black', 'Diameter zwart (mm)')}${fld('inner', 'Diameter binnen-10 / X (mm)')}</div>
      <p class="mute">Voorbeeld ISSF 10m luchtpistool: 11,5 27,5 43,5 … 155,5 — zwart 59,5 mm.</p>`}
    ${isStd ? '<button class="btn" data-act="reset">Standaardmaten herstellen</button>' : p.id ? '<button class="btn red" data-act="del">Verwijderen</button>' : ''}</div>`;
  const num = k => parseFloat(String($('#t_' + k).value).replace(',', '.')) || 0;
  const read = () => {
    const t = { ...base, name: $('#t_name').value };
    if (oval) Object.assign(t, { w: num('w'), h: num('h'), r0: num('r0'), c0: num('c0') });
    else {
      const d = ($('#t_d').value.match(/\d+(?:[.,]\d+)?/g) || []).map(v => +v.replace(',', '.')).filter(v => v > 0).sort((a, b) => a - b).slice(0, 10);
      Object.assign(t, { d: d.length ? d : base.d, black: num('black'), inner: num('inner') });
    }
    delete t.ten; delete t.step; delete t.rings; delete t.estimated;
    return t;
  };
  const draw = () => { const cv = $('#cv'), W = cv.clientWidth, H = oval ? W * 1.5 : W, dpr = devicePixelRatio || 1; cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px'; const t = read(); drawScene(cv.getContext('2d'), W, H, fitView(t, W, H), { target: t, shots: [] }); };
  view().addEventListener('input', draw);
  draw();
  const persist = () => db.put('kv', targetOverrides, 'targets');
  cur.handlers = {
    save: async () => { const t = read(); targetOverrides = targetOverrides.filter(o => o.id !== t.id).concat([t]); await persist(); back(); },
    reset: async () => { targetOverrides = targetOverrides.filter(o => o.id !== base.id); await persist(); back(); },
    del: async () => { targetOverrides = targetOverrides.filter(o => o.id !== base.id); await persist(); back(); },
  };
};

// ---------- instellingen ----------
VIEWS.settings = async (p, cur) => {
  bar('Instellingen', 'menu');
  const est = await navigator.storage?.estimate?.().catch(() => null);
  view().innerHTML = `<div class="sec">
    <h2>Scannen</h2>
    <p class="mute">De app herkent zelf of de kogelgaten licht (kaart op wit papier of tegen het licht) of donker zijn.</p>
    <label class="f"><input type="checkbox" id="sdec" ${settings.decimals ? 'checked' : ''}> Ook decimale score tonen (bijv. 98,4)</label>
    <label class="f"><input type="checkbox" id="sleft" ${settings.left ? 'checked' : ''}> Linkshandig (spiegelt het advies links/rechts)</label>
    <h2>Competitie</h2>
    <label class="f" for="sneed">Aantal kaarten dat telt</label><input class="f" id="sneed" type="number" min="1" max="50" value="${settings.need}">
    <h2>Gegevens</h2>
    <p class="mute">Alles staat alleen op deze telefoon${est ? ` (${nl(est.usage / 1048576, 1)} MB gebruikt)` : ''}. Maak af en toe een back-up.</p>
    <button class="btn" data-act="exp">Back-up maken</button> <button class="btn" data-act="imp">Back-up terugzetten</button>
    <br><br><button class="btn red" data-act="wipe">Alles wissen</button></div>`;
  $('#sdec').onchange = () => { settings.decimals = $('#sdec').checked; saveSettings(); };
  $('#sleft').onchange = () => { settings.left = $('#sleft').checked; saveSettings(); };
  $('#sneed').onchange = () => { settings.need = Math.max(1, parseInt($('#sneed').value) || 12); saveSettings(); };
  cur.handlers = {
    exp: async () => {
      const cards = await db.all('cards'), photos = {};
      const toUrl = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
      for (const c of cards) for (let i = 0; i < 4; i++) { const k = photoKey(c.id, i), b = await db.get('photos', k); if (b) photos[k] = await toUrl(b); }
      const data = { app: 'schijfscan', v: 2, date: new Date().toISOString(), folders: await db.all('folders'), cards, photos, settings, targets: targetOverrides };
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `schijfscan-backup-${today()}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    },
    imp: async () => {
      const inp = $('#imp'); inp.value = '';
      inp.onchange = async () => {
        try {
          const d = JSON.parse(await inp.files[0].text());
          if (d.app !== 'schijfscan') throw new Error('Geen Schijfscan-back-up');
          if (await ask('Back-up terugzetten?', `${d.folders.length} disciplines en ${d.cards.length} kaarten worden toegevoegd of overschreven${d.photos ? ' (inclusief foto\'s)' : '. Foto\'s zitten niet in deze back-up'}.`) !== 'ok') return;
          for (const f of d.folders) await db.put('folders', f);
          for (const c of d.cards) await db.put('cards', c);
          for (const [k, u] of Object.entries(d.photos || {})) await db.put('photos', await (await fetch(u)).blob(), k);
          await db.put('kv', 0, 'scoreV'); await rescoreAll();
          if (d.targets) { targetOverrides = d.targets; await db.put('kv', targetOverrides, 'targets'); }
          if (d.settings) { settings = { ...settings, ...d.settings }; await saveSettings(); }
          toastMsg('Klaar', 'De back-up is teruggezet.');
        } catch (err) { toastMsg('Mislukt', esc(err.message)); }
      };
      inp.click();
    },
    wipe: async () => {
      if (await ask('Alles wissen?', 'Alle disciplines, kaarten en foto\'s worden verwijderd. Dit kan niet ongedaan worden.', [['Annuleer', ''], ['Alles wissen', 'ok', 'pri']]) !== 'ok') return;
      for (const s of ['folders', 'cards', 'photos']) await db.clear(s);
      toastMsg('Gewist', 'Alle gegevens zijn verwijderd.');
    },
  };
};

VIEWS.help = async () => {
  bar('Help', 'menu');
  view().innerHTML = `<div class="sec help">
  <h3>Zo werkt het</h3><ol>
  <li>Voeg een <b>discipline</b> toe (en eventueel per wapen). Kies kaliber en schietkaart.</li>
  <li>Tik in de discipline op de <b>camera</b> en fotografeer de kaart, of gebruik de camera bovenin op het beginscherm: de app herkent dan zelf de kaart en kiest de bijpassende discipline.</li>
  <li>De app zoekt het zwarte richtvlak, herkent het kaarttype, vindt de kogelgaten en telt de score.</li>
  <li><b>Oranje</b> schoten zijn twijfelgevallen (overlappende gaten, schot op de lijn, onduidelijk gat). Controleer ze en sleep ze zo nodig naar de juiste plek.</li>
  <li>Ontbreekt een schot? Tik op <b>+ Schot</b> en tik op het gat. Een verkeerd schot selecteer je en wis je met <b>Wis</b>.</li></ol>
  <h3>Goede foto maken</h3>
  <p>Fotografeer <b>één schijf tegelijk</b>, recht van voren, zo groot mogelijk in beeld maar met de rand van de kaart rondom zichtbaar. Leg de kaart plat (niet gekreukt) en vermijd harde schaduw en spiegeling. Op wit papier of tegen het licht zijn de gaten het best te zien, maar dat is niet verplicht.</p>
  <h3>Militair Pistool en Service Pistol</h3>
  <p>Deze disciplines worden op meerdere schijven geschoten (Militair Pistool 3 kaarten, Service Pistol 2 kaarten). Scan de eerste kaart; in het bewerkscherm tik je daarna op <b>Kaart Rechts scannen</b> (bij Militair Pistool: Kaart Midden en Kaart Rechts). Met de tabs wissel je tussen Kaart Links en Kaart Rechts. Elke kaart heeft 12 gaten (Service Pistol), samen 24 treffers. Staan er op een kaart meer treffers dan toegestaan, dan tellen de hoogste overtollige treffers niet mee.</p>
  <h3>Score</h3>
  <p>Er wordt geteld volgens het KNSA-reglement en de ISSF-regels: raakt de rand van het kogelgat de buitenrand van een ringlijn, dan telt de hogere ring. De app rekent met de schotmaat (flens) uit het reglement (5,6 mm voor .22; 9,65 mm voor .38/9 mm; 11,66 mm voor .45/Militair Pistool; 8,0 mm voor .308) plus de flenstolerantie van 0,05 mm en de halve lijndikte van de ringlijn. Bij de KKG-schijf model 1986 telt een 10 alleen als de schotmaat het witte punt geheel bedekt. Controleer het kaliber bij de discipline.</p>
  <h3>Interne competitie</h3>
  <p>Per discipline tellen de <b>12 beste kaarten</b> van het jaar. Lever je meer dan 12 kaarten in, dan vervangt een hogere score automatisch de laagste. Het scherm Competitie laat je gemiddelde zien, welke kaarten meetellen en welke score je nodig hebt om je gemiddelde te verbeteren. Zet bij een trainingskaart het vinkje ‘Telt mee’ uit.</p>
  <h3>Kaart niet herkend?</h3>
  <p>Controleer onder <b>Schijven</b> of de maten van de kaart kloppen (meet de diameter van het zwart en van de 10-ring). De maten zijn overgenomen uit het KNSA wedstrijdreglement. Je kunt altijd zelf schoten plaatsen of de score handmatig invoeren.</p>
  <h3>Gegevens</h3><p>Alles blijft op je telefoon. Maak via Instellingen af en toe een back-up.</p></div>`;
};

// ---------- analyse & advies (opbouw naar MantisX: richting, per schot, spoor) ----------
const polar = (cx, cy, r, deg) => { const a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
function wedge(cx, cy, r0, r1, a0, a1) {
  const [x0, y0] = polar(cx, cy, r1, a0), [x1, y1] = polar(cx, cy, r1, a1), [x2, y2] = polar(cx, cy, r0, a1), [x3, y3] = polar(cx, cy, r0, a0);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r1} ${r1} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}A${r0} ${r0} 0 0 0 ${x3.toFixed(1)} ${y3.toFixed(1)}Z`;
}
const advHtml = list => list.map(a => `<div class="adv ${a.soort}"><b>${esc(a.titel)}</b><div>${esc(a.tekst)}</div></div>`).join('');

const causesFor = oorzaken;

VIEWS.analyse = async (p, cur) => {
  const c = await db.get('cards', p.id);
  if (!c) return back();
  const f = await db.get('folders', c.folderId), t = tgt(c.target || f?.target), d = discOf(f?.disc);
  bar('Analyse', 'back', '', f ? folderTitle(f) : '');
  const shots = c.shots || [];
  if (c.manual || !shots.length) { view().innerHTML = '<div class="empty"><b>Geen schoten</b>Analyse is alleen mogelijk bij een gescande kaart.</div>'; return; }
  const an = analyse(shots, t, { w: d.w, dist: d.dist, left: settings.left });
  const scores = shots.map(s => s.score);
  const low = lowRing(t), avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  const ratio = (avg - low) / (10 - low);
  const rate = ratio >= 0.9 ? 'UITSTEKEND SCHIETEN' : ratio >= 0.75 ? 'GOED SCHIETEN' : ratio >= 0.5 ? 'REDELIJK, ER ZIT WINST IN' : 'RUIMTE OM TE VERBETEREN';
  let tab = 'dir', sel = -1;
  const secStats = SECTORS.map((_, i) => { const l = an.pts.filter(q => Math.round(((Math.atan2(q.x, -q.y) * 12 / (2 * Math.PI)) % 12 + 12) % 12 / 1.5) % 8 === i); return { n: l.length, avg: l.length ? l.reduce((a, q) => a + q.s.score, 0) / l.length : 0 }; });
  const maxN = Math.max(1, ...secStats.map(x => x.n));

  const dirSvg = () => {
    let sv = `<svg viewBox="0 0 280 280" class="chart" role="img" aria-label="Richting en grootte"><circle cx="140" cy="140" r="122" fill="#2c2c2c"/>`;
    secStats.forEach((x, i) => {
      const a0 = i * 45 - 22.5, a1 = a0 + 45, op = x.n ? 0.25 + 0.75 * x.n / maxN : 0.06;
      sv += `<path d="${wedge(140, 140, 46, 120, a0 + 0.8, a1 - 0.8)}" fill="#f39200" fill-opacity="${op.toFixed(2)}" stroke="${sel === i ? '#fff' : '#444'}" stroke-width="${sel === i ? 2.5 : 1}" data-act="sec" data-i="${i}"/>`;
      const [tx, ty] = polar(140, 140, 86, i * 45);
      sv += `<text x="${tx.toFixed(1)}" y="${(ty - 2).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="18" font-weight="700" pointer-events="none">${x.n || ''}</text>`;
      if (x.n) sv += `<text x="${tx.toFixed(1)}" y="${(ty + 13).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="11" pointer-events="none">gem. ${nl(x.avg, 1)}</text>`;
    });
    sv += `<circle cx="140" cy="140" r="42" fill="#1e1e1e"/><text x="140" y="138" text-anchor="middle" fill="#fff" font-size="26" font-weight="700">${nl(avg, 1)}</text><text x="140" y="156" text-anchor="middle" fill="#aaa" font-size="11">gem. score</text></svg>`;
    return sv;
  };
  const perSvg = () => {
    const W = 320, H = 190, pl = 28, pr = 8, pt = 10, pb = 22, n = scores.length;
    const lo = Math.max(0, Math.min(...scores, 10) - 1), hi = 10.5;
    const x = i => pl + (n < 2 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (n - 1)), y = v => pt + (hi - v) / (hi - lo) * (H - pt - pb - 38);
    const dev = an.pts.map(q => Math.hypot(q.x - an.mx, q.y - an.my)), dm = Math.max(1, ...dev);
    let sv = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Score per schot">`;
    for (let v = Math.ceil(lo); v <= 10; v++) sv += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="#444" stroke-width="0.6"/><text x="${pl - 5}" y="${y(v) + 4}" text-anchor="end" fill="#aaa" font-size="10">${v}</text>`;
    sv += `<line x1="${pl}" x2="${W - pr}" y1="${y(avg)}" y2="${y(avg)}" stroke="#f39200" stroke-dasharray="4 4"/>`;
    sv += `<polyline fill="none" stroke="#fff" stroke-width="2" points="${scores.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/>`;
    sv += scores.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4" fill="#f39200"/>`).join('');
    const by = H - pb;
    sv += scores.map((v, i) => `<rect x="${(x(i) - 5).toFixed(1)}" y="${(by - dev[i] / dm * 32).toFixed(1)}" width="10" height="${(dev[i] / dm * 32).toFixed(1)}" fill="#4aa3df" opacity="0.8"/><text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#aaa" font-size="9">${i + 1}</text>`).join('');
    return sv + '</svg>';
  };
  const spoor = () => {
    const rows = an.pts.map((q, i) => `<tr><td>${i + 1}</td><td><b>${q.s.score}</b></td><td>${nl(Math.hypot(q.x - an.mx, q.y - an.my), 1)} mm</td></tr>`).join('');
    return `<canvas class="tgt ro" id="spc"></canvas><table class="tbl"><tr><th>Schot</th><th>Score</th><th>Afstand tot groepsmidden</th></tr>${rows}</table>`;
  };
  const drawSpoor = () => {
    const cv = $('#spc'); if (!cv) return;
    const W = cv.clientWidth, H = Math.round(Math.min(W, Math.max(280, innerHeight * 0.55))), dpr = devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f8e7c2'; ctx.fillRect(0, 0, W, H);
    const v = fitView(t, W, H, 6); drawTarget(ctx, t, v, false);
    ctx.strokeStyle = 'rgba(0,150,255,.9)'; ctx.lineWidth = 2; ctx.beginPath();
    shots.forEach((s, i) => { const X = v.ox + s.x * v.s, Y = v.oy + s.y * v.s; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
    ctx.stroke();
    shots.forEach((s, i) => {
      const X = v.ox + s.x * v.s, Y = v.oy + s.y * v.s;
      ctx.fillStyle = '#f39200'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X, Y, 8, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#000'; ctx.font = '700 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), X, Y + 0.5);
    });
  };
  const adv = advies(an);
  const paint = () => {
    const body = tab === 'dir' ? dirSvg() + `<div class="mute" style="text-align:center">Tik op een segment voor mogelijke oorzaken${settings.left ? ' (gespiegeld voor linkshandig)' : ''}.</div>`
      + (sel >= 0 ? `<div class="sec"><h3>Segment ${SECTORS[sel]}: ${secStats[sel].n} schot${secStats[sel].n === 1 ? '' : 'ten'}</h3>${advHtml(causesFor(an, sel)) || '<p class="mute">Geen specifieke oorzaken voor deze richting.</p>'}</div>` : '')
      : tab === 'per' ? perSvg() + `<div class="mute" style="text-align:center">Wit: score per schot · oranje stippellijn: gemiddelde · blauwe balken: afstand tot het groepsmidden<br>(de volgorde is die van de kaart; een foto geeft de werkelijke schietvolgorde niet prijs)</div><div class="rate">${rate}</div>`
      : spoor();
    $('#anb').innerHTML = body;
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    if (tab === 'trace') drawSpoor();
  };
  view().innerHTML = `<div class="sec"><div style="display:flex;justify-content:space-between;align-items:baseline"><div><div class="mute">Score</div><div class="avg" style="font-size:36px">${cardTotal(c)}</div></div>
    <div class="mute" style="text-align:right">${an.n} schoten<br>spreiding ${nl(an.spreadMm, 1)} mm<br>trefpunt ${nl(an.off, 1)} mm ${an.dir}</div></div>
    <div class="tabs"><span class="seg"><button data-act="tab" data-tab="dir" class="on">Richting</button><button data-act="tab" data-tab="per">Per schot</button><button data-act="tab" data-tab="trace">Spoor</button></span></div></div>
    <div id="anb" class="sec"></div>
    <div class="sec"><h2>Advies voor een betere score</h2>${advHtml(adv)}
    <p class="mute">Gebaseerd op groepenanalyse, de pistol- en rifle-correction charts (MantisX) en schiettheorie. Het zijn indicaties op basis van het schotbeeld, geen zekerheden.</p></div>`;
  paint();
  const ro = new ResizeObserver(() => { if (tab === 'trace') drawSpoor(); }); ro.observe(view()); edCleanup = () => ro.disconnect();
  cur.handlers = {
    tab: a => { tab = a.dataset.tab; paint(); },
    sec: a => { sel = sel === +a.dataset.i ? -1 : +a.dataset.i; paint(); },
  };
};

// ---------- analyse van de hele discipline (gemiddelde fouten over de serie) + heatmap ----------
function dirChart(an, sel) {
  const st = SECTORS.map((_, i) => { const l = an.pts.filter(q => sectorOf(q.x, q.y) === i); return { n: l.length, avg: l.length ? l.reduce((a, q) => a + q.s.score, 0) / l.length : 0 }; });
  const mx = Math.max(1, ...st.map(x => x.n)), avg = an.pts.reduce((a, q) => a + q.s.score, 0) / an.n;
  let sv = `<svg viewBox="0 0 280 280" class="chart" role="img" aria-label="Richting en grootte"><circle cx="140" cy="140" r="122" fill="#2c2c2c"/>`;
  st.forEach((x, i) => {
    const a0 = i * 45 - 22.5, a1 = a0 + 45, op = x.n ? 0.25 + 0.75 * x.n / mx : 0.06;
    sv += `<path d="${wedge(140, 140, 46, 120, a0 + 0.8, a1 - 0.8)}" fill="#f39200" fill-opacity="${op.toFixed(2)}" stroke="${sel === i ? '#fff' : '#444'}" stroke-width="${sel === i ? 2.5 : 1}" data-act="sec" data-i="${i}"/>`;
    const [tx, ty] = polar(140, 140, 86, i * 45);
    sv += `<text x="${tx.toFixed(1)}" y="${(ty - 2).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="18" font-weight="700" pointer-events="none">${x.n || ''}</text>`;
    if (x.n) sv += `<text x="${tx.toFixed(1)}" y="${(ty + 13).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="11" pointer-events="none">gem. ${nl(x.avg, 1)}</text>`;
  });
  return { svg: sv + `<circle cx="140" cy="140" r="42" fill="#1e1e1e"/><text x="140" y="138" text-anchor="middle" fill="#fff" font-size="26" font-weight="700">${nl(avg, 1)}</text><text x="140" y="156" text-anchor="middle" fill="#aaa" font-size="11">gem. schot</text></svg>`, st };
}

VIEWS.heat = async (p, cur) => {
  const { folders, cards } = await loadAll();
  const fmap = new Map(folders.map(f => [f.id, f])), d = discOf(p.disc), yr = p.year || String(new Date().getFullYear());
  bar('Analyse discipline', 'back', '', d.name);
  const list = cards.filter(c => fmap.get(c.folderId)?.disc === p.disc && !c.manual && c.comp !== false && c.date.startsWith(yr) && c.shots?.length)
    .map(c => ({ ...c, total: cardTotal(c) })).sort((a, b) => a.date.localeCompare(b.date));
  const r = competition(list, settings.need);
  if (!list.length) { view().innerHTML = '<div class="empty"><b>Geen gescande kaarten</b>Voor deze analyse zijn gescande kaarten met schoten nodig.</div>'; return; }
  const cnt = {}; list.forEach(c => { const k = c.target || fmap.get(c.folderId).target; cnt[k] = (cnt[k] || 0) + 1; });
  const t = tgt(Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0]);
  let all = false, tab = 'dir', sel = -1;
  const o = { w: d.w, dist: d.dist, left: settings.left };
  const paint = () => {
    const use = list.filter(c => (all || r.ids.has(c.id)) && (c.target || fmap.get(c.folderId).target) === t.id);
    const per = use.map(c => ({ c, total: c.total, date: c.date, an: analyse(c.shots, t, o) }));
    const shots = use.flatMap(c => c.shots);
    const an = analyse(shots, t, o);
    if (!an) { view().innerHTML = '<div class="empty">Geen schoten.</div>'; return; }
    let body = '';
    if (tab === 'dir') {
      const ch = dirChart(an, sel);
      body = ch.svg + `<div class="mute" style="text-align:center">Alle ${an.n} schoten samen · tik op een segment voor mogelijke oorzaken</div>`
        + (sel >= 0 ? `<h3>Segment ${SECTORS[sel]}: ${ch.st[sel].n} schot${ch.st[sel].n === 1 ? '' : 'ten'}</h3>${advHtml(oorzaken(an, sel)) || '<p class="mute">Geen specifieke oorzaken voor deze richting.</p>'}` : '');
    } else if (tab === 'card') {
      const W = 320, H = 200, pl = 30, pr = 8, pt = 10, pb = 22, n = per.length, tot = per.map(x => x.total);
      const lo = Math.max(0, Math.min(...tot) - 5), hi = Math.max(...tot) + 2, avg = tot.reduce((a, b) => a + b, 0) / n;
      const x = i => pl + (n < 2 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (n - 1)), y = v => pt + (hi - v) / (hi - lo || 1) * (H - pt - pb - 44);
      const offs = per.map(q => q.an ? q.an.off : 0), om = Math.max(1, ...offs);
      let sv = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Score per kaart">`;
      sv += `<line x1="${pl}" x2="${W - pr}" y1="${y(avg)}" y2="${y(avg)}" stroke="#f39200" stroke-dasharray="4 4"/><text x="${pl - 4}" y="${y(avg) + 4}" text-anchor="end" fill="#f39200" font-size="10">${Math.round(avg)}</text>`;
      sv += `<polyline fill="none" stroke="#fff" stroke-width="2" points="${tot.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/>`;
      sv += tot.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4" fill="#f39200"/><text x="${x(i).toFixed(1)}" y="${(y(v) - 8).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="9">${v}</text>`).join('');
      sv += offs.map((v, i) => `<rect x="${(x(i) - 5).toFixed(1)}" y="${(H - pb - v / om * 34).toFixed(1)}" width="10" height="${(v / om * 34).toFixed(1)}" fill="#4aa3df" opacity="0.8"/><text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#aaa" font-size="9">${i + 1}</text>`).join('');
      body = sv + `</svg><div class="mute" style="text-align:center">Wit: score per kaart · oranje stippellijn: gemiddelde · blauwe balken: afstand trefpunt tot midden (mm)</div>`
        + `<table class="tbl"><tr><th>#</th><th>Datum</th><th>Score</th><th>Trefpunt</th><th>Spreiding</th></tr>${per.map((q, i) => `<tr><td>${i + 1}</td><td>${fdate(q.date)}</td><td><b>${q.total}</b></td><td>${q.an ? `${nl(q.an.off, 1)} mm ${q.an.dir}` : '–'}</td><td>${q.an ? nl(q.an.spreadMm, 1) + ' mm' : '–'}</td></tr>`).join('')}</table>`;
    } else body = `<canvas class="tgt ro" id="hm"></canvas><div class="legend"><i></i><span>weinig</span><span>veel schoten</span></div><p class="mute">Wit kruis = gemiddeld trefpunt over alle schoten.</p>`;
    view().innerHTML = `<div class="sec"><div class="mute">${esc(d.name)} · ${yr} · ${an.n} schoten op ${use.length} kaart${use.length === 1 ? '' : 'en'} · gemiddelde stand ${nl(r.avg)}</div>
      <span class="seg"><button data-act="hm" data-a="0" class="${all ? '' : 'on'}">Tellende kaarten</button><button data-act="hm" data-a="1" class="${all ? 'on' : ''}">Alle kaarten</button></span>
      <div class="tabs"><span class="seg"><button data-act="dtab" data-tab="dir" class="${tab === 'dir' ? 'on' : ''}">Richting</button><button data-act="dtab" data-tab="card" class="${tab === 'card' ? 'on' : ''}">Per kaart</button><button data-act="dtab" data-tab="heat" class="${tab === 'heat' ? 'on' : ''}">Heatmap</button></span></div></div>
      <div class="sec">${body}</div>
      <div class="sec"><h2>Gemiddelde fouten over de serie</h2>${advHtml(serieAdvies(per, an))}
      <p class="mute">Gebaseerd op alle schoten van de gekozen kaarten. Patronen die in meerdere kaarten terugkomen zijn systematisch en dus goed te corrigeren.</p></div>`;
    if (tab === 'heat') { const cv = $('#hm'), H = Math.round(Math.min(cv.clientWidth, Math.max(280, innerHeight * 0.55))); cv.style.height = H + 'px'; drawHeat(cv, t, shots, { h: H }); }
  };
  paint();
  cur.handlers = { hm: a => { all = a.dataset.a === '1'; sel = -1; paint(); }, dtab: a => { tab = a.dataset.tab; sel = -1; paint(); }, sec: a => { sel = sel === +a.dataset.i ? -1 : +a.dataset.i; paint(); } };
};

// Reglement 2026: schotmaat en ringlijnen anders gewaardeerd; bestaande kaarten eenmalig opnieuw tellen.
async function rescoreAll() {
  if ((await db.get('kv', 'scoreV')) >= 3) return;
  const oldMm = { '9': 9.65, '9.1': 9.65, '11.5': 11.66, '7.8': 8 };
  const folders = await db.all('folders'), fm = new Map(folders.map(f => [f.id, f]));
  for (const f of folders) { const n = oldMm[String(f.calMm)]; if (n && CALIBERS.some(c => c.label === f.cal && c.mm === n)) await db.put('folders', Object.assign(f, { calMm: n })); }
  for (const c of await db.all('cards')) {
    const f = fm.get(c.folderId);
    if (!f || c.manual || !c.shots?.length) continue;
    const t = tgt(c.target || f.target);
    c.shots = c.shots.map(s => ({ ...s, ...scoreShot(t, s.x, s.y, f.calMm) }));
    c.calMm = f.calMm; c.total = shotsTotal(c.shots, f);
    await db.put('cards', c);
  }
  await db.put('kv', 3, 'scoreV');
}

// ---------- start ----------
(async () => {
  try {
    settings = { ...settings, ...(await db.get('kv', 'settings') || {}) };
    targetOverrides = await db.get('kv', 'targets') || [];
    for (const f of await db.all('folders')) {
      const d = DISCIPLINES.find(x => x.abbr === f.disc);
      if (d?.sheets && (f.sheets !== d.sheets || f.shots !== d.shots)) await db.put('folders', { ...f, sheets: d.sheets, shots: d.shots });
    }
    await rescoreAll();
  } catch (e) { console.warn(e); }
  navigator.storage?.persist?.().catch(() => {});
  stack.push({ view: 'home', params: {} });
  history.replaceState({ d: 1 }, '');
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
