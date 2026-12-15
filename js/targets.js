// Schijfdefinities (mm) volgens ISSF en het KNSA Schiet- en Wedstrijdreglement.
// kind 'round': d = diameters van de ringen, beginnend bij de 10 (d[0]) naar buiten. black = diameter zwart.
// kind 'oval' : Militair/Service Pistol-schijf (KNSA deel VI art. 3.4). Zone 10..6 is een "stadion":
//               halve cirkels met straal r0*f, middelpunten op ±c0*f, f = 1..5. w x h = zwart vlak.

const lin = (ten, step, n = 10) => Array.from({ length: n }, (_, i) => +(ten + i * step).toFixed(2));

export const TARGETS = [
  { id: 'issf10lp', kind: 'round', name: 'ISSF 10m Luchtpistool (ook KK-pistool 10m)', d: lin(11.5, 16), black: 59.5, inner: 5.0 },
  { id: 'issf25p', kind: 'round', name: 'ISSF 25m Precisie / 50m Pistool / 100m Geweer', d: lin(50, 50), black: 200, inner: 25 },
  { id: 'issf25rf', kind: 'round', name: 'ISSF 25m Snelvuur / Duel', d: lin(100, 80, 6), black: 500, inner: 50, prior: -0.5 },
  { id: 'issf50g', kind: 'round', name: 'ISSF 50m Klein kaliber geweer', d: lin(10.4, 16), black: 112.4, inner: 5 },
  { id: 'issf10lg', kind: 'round', name: 'ISSF 10m Luchtgeweer', d: lin(0.5, 5), black: 30.5, inner: 0, prior: -1 },
  { id: 'issf300g', kind: 'round', name: 'ISSF 300m Geweer', d: lin(100, 100), black: 600, inner: 50, noAuto: true },
  { id: 'woerden', kind: 'round', name: 'KNSA 100m Geweer "Woerden"', d: [28, 61, 95, 128, 161, 195, 228, 261, 295, 328], black: 195, inner: 11 },
  { id: 'bds1', kind: 'round', name: 'BDS 100m Geweer (Z1 "Spiegel Nr. 1")', d: lin(34, 34), black: 204, inner: 17 },
  { id: 'knsa12kk', cover10: true, mouR: 3.4, kind: 'round', name: 'KNSA 12m Klein kaliber geweer, model 1986 (5 visuelen)', d: [1.4, 2.7, 6.8, 10.9, 15, 20, 25, 30, 35, 40], black: 25, inner: 0, prior: -0.5, bulls: [[0, 0], [-45, -55], [45, -55], [-45, 55], [45, 55]] },
  { id: 'kkk12', mouR: 6.25, kind: 'round', name: 'KNSA 12m Klein kaliber karabijn, KKK-schijf (5 visuelen)', d: [12.5, 25, 37.5, 50, 62.5], black: 50, inner: 0, bulls: [[0, 0], [-49, -55], [49, -55], [-49, 55], [49, 55]] },
  { id: 'pg300', kind: 'round', name: 'KNSA PG300 visueel (Precisie Geweer 300m)', d: [30, 57, 85, 112, 139, 166, 194, 221, 248, 275], black: 0, inner: 11, noAuto: true },
  { id: 'pg100', kind: 'round', name: 'KNSA PG100 visueel (Precisie Geweer 100m)', d: [3, 10, 20, 30, 40, 50, 60], black: 0, inner: 0, noAuto: true },
  { id: 'mp_gk', kind: 'oval', name: 'Militair Pistool / Service Pistol Groot Kaliber (76×45)', r0: 50, c0: 25, w: 430, h: 740 },
  { id: 'sp_kk', kind: 'oval', name: 'Service Pistol Klein Kaliber (50×35)', r0: 30, c0: 15, w: 330, h: 480 },
];

// Schijven met dezelfde afmetingen als een andere schijf, maar met eigen naam (herkenning gaat via het origineel)
const alias = (id, of, name) => { const b = TARGETS.find(t => t.id === of); TARGETS.push({ ...b, id, name, noAuto: true, alias: of }); };
alias('kkp25', 'issf25p', 'KNSA 25m Klein kaliber pistool (precisie)');
alias('gkp25', 'issf25p', 'KNSA 25m Grootkaliber pistool (precisie)');
alias('kkp10', 'issf10lp', 'KNSA 10m Klein kaliber pistool');

export const CALIBERS = [
  { label: '.22 LR', mm: 5.6 },
  { label: '4.5mm (lucht)', mm: 4.5 },
  { label: '.223 / 5.56', mm: 5.7 },
  { label: '9mm', mm: 9.65 },
  { label: '.38 / .357', mm: 9.65 },
  { label: '.40 S&W', mm: 10.2 },
  { label: '.45 ACP', mm: 11.66 },
  { label: '7.62 / .308', mm: 8.0 },
  { label: '.44', mm: 10.9 },
  { label: 'Schotmaat .38 (9,65 mm)', mm: 9.65 },
  { label: 'Schotmaat .459 (11,66 mm)', mm: 11.66 },
];

// Disciplines. shots = schoten per competitiekaart, sheets = aantal schijven per kaart.
// gauge = schotmaat (flens) uit het KNSA-reglement; die bepaalt de telling op de lijn.
export const DISCIPLINES = [
  // --- interne competitie SV Beilen ---
  { g: 'beilen', abbr: 'DSR', name: 'DSR / Dynamic Service Rifle', target: 'woerden', cal: '.223 / 5.56', shots: 10, w: 'rifle', dist: 100 },
  { g: 'beilen', abbr: 'DB', name: 'Dynamisch Beilen / Action Shooting', target: 'issf25p', cal: '9mm', shots: 10, w: 'pistol' },
  { g: 'beilen', abbr: 'GKG', name: 'Groot Kaliber Geweer', target: 'woerden', cal: '7.62 / .308', shots: 10, w: 'rifle', dist: 100 },
  { g: 'beilen', abbr: 'GKG-AR', name: 'Groot Kaliber Geweer AR-15', target: 'woerden', cal: '.223 / 5.56', shots: 10, w: 'rifle', dist: 100 },
  { g: 'beilen', abbr: 'GKP', name: 'Groot Kaliber Pistool / Revolver', target: 'issf25p', cal: '9mm', shots: 10, w: 'pistol', dist: 25 },
  { g: 'beilen', abbr: 'KKG', name: 'Klein Kaliber Geweer', target: 'issf50g', cal: '.22 LR', shots: 10, w: 'rifle', dist: 50 },
  { g: 'beilen', abbr: 'KKPG', name: 'Klein Kaliber Precisie Geweer', target: 'issf50g', cal: '.22 LR', shots: 10, w: 'rifle', dist: 50 },
  { g: 'beilen', abbr: 'KKK', name: 'Klein Kaliber Karabijn', target: 'kkk12', cal: '.22 LR', shots: 10, w: 'rifle', dist: 12 },
  { g: 'beilen', abbr: 'KKP', name: 'Klein Kaliber Pistool / Revolver', target: 'issf10lp', cal: '.22 LR', shots: 10, w: 'pistol', dist: 10 },
  { g: 'beilen', abbr: 'LT', name: 'Legacy and Trapper (Lever Action)', target: 'woerden', cal: '.38 / .357', shots: 10, w: 'rifle' },
  { g: 'beilen', abbr: 'MP', name: 'Militair Pistool', target: 'mp_gk', cal: 'Schotmaat .459 (11,66 mm)', shots: 24, sheets: 3, w: 'pistol', dist: 25 },
  { g: 'beilen', abbr: 'SPL', name: 'Service Pistol / Licht', target: 'sp_kk', cal: '.22 LR', shots: 24, sheets: 2, w: 'pistol', dist: 25 },
  { g: 'beilen', abbr: 'SPZ', name: 'Service Pistol / Zwaar', target: 'mp_gk', cal: 'Schotmaat .459 (11,66 mm)', shots: 24, sheets: 2, w: 'pistol', dist: 25 },
  // --- KNSA Schiet- en Wedstrijdreglement ---
  { g: 'knsa', abbr: 'LG10', name: 'Luchtgeweer 10m', target: 'issf10lg', cal: '4.5mm (lucht)', shots: 10, w: 'rifle', dist: 10 },
  { g: 'knsa', abbr: 'LP10', name: 'Luchtpistool 10m', target: 'issf10lp', cal: '4.5mm (lucht)', shots: 10, w: 'pistol', dist: 10 },
  { g: 'knsa', abbr: 'KKG50', name: 'KK Geweer / Karabijn 50m', target: 'issf50g', cal: '.22 LR', shots: 10, w: 'rifle', dist: 50 },
  { g: 'knsa', abbr: 'KKG100', name: 'KK Geweer / Karabijn 100m (Woerden)', target: 'woerden', cal: '.22 LR', shots: 10, w: 'rifle', dist: 100 },
  { g: 'knsa', abbr: 'KKG12', name: 'KK Geweer 12m (KKG-schijf)', target: 'knsa12kk', cal: '.22 LR', shots: 10, w: 'rifle', dist: 12 },
  { g: 'knsa', abbr: 'KKK12', name: 'KK Karabijn 12m (KKK-schijf)', target: 'kkk12', cal: '.22 LR', shots: 10, w: 'rifle', dist: 12 },
  { g: 'knsa', abbr: 'KKP25', name: 'Klein kaliber pistool 25m', target: 'kkp25', cal: '.22 LR', shots: 10, w: 'pistol', dist: 25 },
  { g: 'knsa', abbr: 'GKP25', name: 'Grootkaliber pistool 25m', target: 'gkp25', cal: '9mm', shots: 10, w: 'pistol', dist: 25 },
  { g: 'knsa', abbr: 'GKG100', name: 'Groot Kaliber Geweer 100m (Woerden)', target: 'woerden', cal: '7.62 / .308', shots: 10, w: 'rifle', dist: 100 },
  { g: 'knsa', abbr: 'BDS100', name: 'BDS 100m Geweer (Z1)', target: 'bds1', cal: '.223 / 5.56', shots: 10, w: 'rifle', dist: 100 },
  { g: 'knsa', abbr: 'GKG300', name: 'Groot Kaliber Geweer 300m', target: 'issf300g', cal: '7.62 / .308', shots: 10, w: 'rifle', dist: 300 },
  { g: 'knsa', abbr: 'PG300', name: 'Precisie Geweer 300m (PG300)', target: 'pg300', cal: '7.62 / .308', shots: 10, w: 'rifle', dist: 300 },
  { g: 'knsa', abbr: 'PG100', name: 'Precisie Geweer 100m (PG100)', target: 'pg100', cal: '.22 LR', shots: 10, w: 'rifle', dist: 100 },
  { g: 'knsa', abbr: 'KKP10', name: 'Klein kaliber pistool 10m', target: 'kkp10', cal: '.22 LR', shots: 10, w: 'pistol', dist: 10 },
  { g: 'knsa', abbr: 'VP50', name: 'Vrij pistool 50m', target: 'issf25p', cal: '.22 LR', shots: 10, w: 'pistol', dist: 50 },
  { g: 'knsa', abbr: 'STP25', name: 'Standaard pistool 25m', target: 'issf25p', cal: '.22 LR', shots: 10, w: 'pistol', dist: 25 },
  { g: 'knsa', abbr: 'SPTL', name: 'Sportpistool Licht 25m (precisie)', target: 'issf25p', cal: '.22 LR', shots: 10, w: 'pistol', dist: 25 },
  { g: 'knsa', abbr: 'SPTZ', name: 'Sportpistool Zwaar 25m (precisie)', target: 'issf25p', cal: 'Schotmaat .38 (9,65 mm)', shots: 10, w: 'pistol', dist: 25 },
  { g: 'knsa', abbr: 'DUEL', name: 'Sportpistool 25m duel / Snelvuur', target: 'issf25rf', cal: '.22 LR', shots: 10, w: 'pistol', dist: 25 },
  { g: 'knsa', abbr: 'MKL', name: 'Meesterkaart Licht 25m', target: 'issf25p', cal: '.22 LR', shots: 10, w: 'pistol', dist: 25 },
  { g: 'knsa', abbr: 'MKZ', name: 'Meesterkaart Zwaar 25m', target: 'issf25p', cal: 'Schotmaat .38 (9,65 mm)', shots: 10, w: 'pistol', dist: 25 },
  { g: 'knsa', abbr: 'MP-K', name: 'Militair Pistool (KNSA)', target: 'mp_gk', cal: 'Schotmaat .459 (11,66 mm)', shots: 24, sheets: 3, w: 'pistol', dist: 25 },
  { g: 'knsa', abbr: 'SPKK', name: 'Service Pistol Klein Kaliber', target: 'sp_kk', cal: '.22 LR', shots: 24, sheets: 2, w: 'pistol', dist: 25 },
  { g: 'knsa', abbr: 'SPGK', name: 'Service Pistol Groot Kaliber', target: 'mp_gk', cal: 'Schotmaat .459 (11,66 mm)', shots: 24, sheets: 2, w: 'pistol', dist: 25 },
  { g: 'knsa', abbr: 'AS', name: 'Action Shooting 10m', target: 'issf25p', cal: '9mm', shots: 13, w: 'pistol', dist: 10 },
  { g: 'knsa', abbr: 'HIST', name: 'Historische wapens (ISSF 50m pistoolschijf)', target: 'issf25p', cal: '.45 ACP', shots: 10, w: 'pistol' },
];
export const DISC_GROUPS = { beilen: 'Interne competitie SV Beilen', knsa: 'KNSA wedstrijdreglement' };

// ---------- geometrie ----------
export const lowRing = t => t.kind === 'oval' ? 6 : 11 - t.d.length;
export const ringDia = (t, k) => t.d[10 - k]; // round, k = 10..lowRing
export const outerR = t => t.kind === 'oval' ? Math.hypot(t.w, t.h) / 2 : t.d[t.d.length - 1] / 2;
export const blackR = t => (t.black || t.d[t.d.length - 1]) / 2;
// 1 eenheid in de beeldgeometrie (geom.M) = unitMm(t) millimeter
export const unitMm = t => t.kind === 'oval' ? t.r0 * 5 : blackR(t);
// halve breedte/hoogte van het te tekenen gebied
export const bullsOf = t => t.bulls || [[0, 0]];
// dichtstbijzijnde visueel (5-visuelskaarten) en positie ten opzichte daarvan
export function localOf(t, x, y) {
  let b = bullsOf(t)[0];
  if (t.bulls) for (const c of t.bulls) if (Math.hypot(x - c[0], y - c[1]) < Math.hypot(x - b[0], y - b[1])) b = c;
  return { x: x - b[0], y: y - b[1], b };
}
export const extent = t => {
  if (t.kind === 'oval') return { hw: t.w / 2 + 12, hh: t.h / 2 + 12 };
  const R = outerR(t) + (t.bulls ? 10 : 0);
  return { hw: Math.max(...bullsOf(t).map(b => Math.abs(b[0]))) + R, hh: Math.max(...bullsOf(t).map(b => Math.abs(b[1]))) + R };
};
export const ovalDistance = (t, f, x, y) => ovalDist(t, f, x, y);
// plekken van de ringcijfers (mm), om cijfers niet als kogelgat te tellen
export function digitSpots(t) {
  const out = [];
  if (t.kind === 'oval') {
    for (let f = 1; f <= 4; f++) {
      const rm = t.r0 * (f + 0.5), c = t.c0 * (f + 0.5), sz = t.r0 * 0.55;
      out.push({ x: rm, y: 0, sz }, { x: -rm, y: 0, sz }, { x: 0, y: c + rm, sz }, { x: 0, y: -c - rm, sz });
    }
    return out;
  }
  for (let k = lowRing(t); k <= 9; k++) {
    const a = t.d[10 - k] / 2, b = t.d[9 - k] / 2, rm = (a + b) / 2, sz = (a - b) * 0.75;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) out.push({ x: dx * rm, y: dy * rm, sz });
  }
  return out;
}

// afstand van punt tot rand van ovale zone f (positief = buiten)
function ovalDist(t, f, x, y) {
  const c = t.c0 * f, ay = Math.abs(y);
  const d = ay <= c ? Math.abs(x) : Math.hypot(x, ay - c);
  return d - t.r0 * f;
}

// Score: raakt de rand van het kogelgat (schotmaat) de lijn, dan telt de hogere waarde.
// Reglement (KNSA S&W art. 11 + ISSF GTR 5.2.1): de waarde is die van de hoogste ring die door het kogelgat
// (schotmaat/flens) wordt geraakt; de ringmaten gelden voor de buitenrand van de ringlijn.
// reach = straal waarmee het gat de lijn bereikt: halve schotmaat (+ flenstolerantie 0,05 mm)
// plus de halve lijndikte (ringlijnen zijn 0,1 tot 1,0 mm dik en de foto geeft de lijnmidden).
export const lineWidth = t => t.lw ?? (t.kind === 'oval' ? 0.5 : (t.d[1] - t.d[0]) <= 8 ? 0.2 : (t.d[1] - t.d[0]) <= 20 ? 0.3 : 0.75);
export const reach = (t, calMm) => calMm / 2 + 0.025 + lineWidth(t) / 2;
export function scoreShot(t, x, y, calMm) {
  const g = reach(t, calMm);
  let score = 0, dec = 0;
  if (t.kind === 'oval') {
    const inCard = Math.abs(x) <= t.w / 2 + g && Math.abs(y) <= t.h / 2 + g;
    for (let k = 10; k >= 6; k--) if (ovalDist(t, 11 - k, x, y) - g <= 0) { score = k; break; }
    if (!inCard) score = 0;
    return { score, inner: false, dec: score, dist: Math.hypot(x, y) };
  }
  if (t.bulls) { const l = localOf(t, x, y); x = l.x; y = l.y; }
  const e = Math.hypot(x, y) - g;
  // KKG-schijf model 1986: 10 alleen als de schotmaat het witte punt geheel bedekt
  const top = t.cover10 ? (Math.hypot(x, y) + t.d[0] / 2 <= calMm / 2 + 0.025 ? 10 : 9) : 10;
  for (let k = top; k >= lowRing(t); k--) if (e <= ringDia(t, k) / 2) { score = k; break; }
  // mouche: bij 12m-schijven moet het schot geheel binnen de mouchering vallen
  const inner = t.mouR ? Math.hypot(x, y) + calMm / 2 <= t.mouR : t.inner > 0 && e <= t.inner / 2;
  if (score > 0) {
    const outer = ringDia(t, score) / 2, innerR = score < 10 ? ringDia(t, score + 1) / 2 : 0;
    const band = score < 10 ? outer - innerR : (t.d[1] - t.d[0]) / 2;
    const tenths = Math.floor((outer - e) / band * 10);
    dec = score + Math.min(9, Math.max(0, tenths)) / 10;
  }
  return { score, inner, dec: Math.round(dec * 10) / 10, dist: Math.hypot(x, y) }; // dist: afstand tot het (dichtstbijzijnde) midden
}

// afstand (mm) tot de dichtstbijzijnde scoregrens; gebruikt voor "twijfel op de lijn"
export function borderDistance(t, x, y, calMm) {
  const g = reach(t, calMm);
  let best = Infinity;
  if (t.kind === 'oval') { for (let f = 1; f <= 5; f++) best = Math.min(best, Math.abs(ovalDist(t, f, x, y) - g)); return best; }
  if (t.bulls) { const l = localOf(t, x, y); x = l.x; y = l.y; }
  const e = Math.hypot(x, y) - g;
  for (let k = 10; k >= lowRing(t); k--) best = Math.min(best, Math.abs(e - ringDia(t, k) / 2));
  return best;
}
export const borderTol = t => t.kind === 'oval' ? 1.2 : Math.max(0.3, (t.d[1] - t.d[0]) * 0.015);

export function groupStats(shots) {
  const n = shots.length;
  if (!n) return null;
  const mx = shots.reduce((a, s) => a + s.x, 0) / n;
  const my = shots.reduce((a, s) => a + s.y, 0) / n;
  const meanR = shots.reduce((a, s) => a + Math.hypot(s.x - mx, s.y - my), 0) / n;
  let es = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++)
    es = Math.max(es, Math.hypot(shots[i].x - shots[j].x, shots[i].y - shots[j].y));
  return { mx, my, meanR, es };
}

// Interne competitie: de 12 hoogste kaarten tellen (elke kaart na de 12e vervangt een lagere score).
export function competition(cards, need = 12) {
  const sorted = [...cards].sort((a, b) => b.total - a.total || a.date.localeCompare(b.date));
  const counting = sorted.slice(0, need);
  const ids = new Set(counting.map(c => c.id));
  const sum = counting.reduce((a, c) => a + c.total, 0);
  const avg = counting.length ? sum / counting.length : 0;
  const lowest = counting.length >= need ? counting[counting.length - 1].total : null;
  return { counting, ids, avg, sum, count: cards.length, missing: Math.max(0, need - cards.length), lowest };
}

// naam van kaart i van n kaarten per discipline (Service Pistol: links/rechts, Militair Pistool: links/midden/rechts)
export const sheetName = (i, n) => n === 2 ? ['Kaart Links', 'Kaart Rechts'][i] : n === 3 ? ['Kaart Links', 'Kaart Midden', 'Kaart Rechts'][i] : `Kaart ${i + 1}`;
