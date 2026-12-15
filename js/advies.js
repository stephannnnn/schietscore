// Schotbeeldanalyse en advies per kaart.
// Bronnen: "Groepen en schotbeeldanalyse" (Thijsse Schietsport Advies) voor geweer,
// MantisX Pistol/Rifle handleiding (Direction & Magnitude / correction chart) voor pistool,
// algemene schiettheorie (o.a. schiettechniek.nl: houding, ademhaling, trekkeraanslag, nazwaai).
import { localOf, outerR } from './targets.js';

const sum = a => a.reduce((s, v) => s + v, 0);
const mean = a => (a.length ? sum(a) / a.length : 0);
const sd = a => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(sum(a.map(v => (v - m) ** 2)) / (a.length - 1)); };
const MOA = (mm, distM) => Math.atan(mm / (distM * 1000)) * 180 / Math.PI * 60;

// Klokrichting van een afwijking (dx rechts, dy omlaag): 12 = boven, 3 = rechts.
export const clockOf = (dx, dy) => ((Math.atan2(dx, -dy) * 12 / (2 * Math.PI)) % 12 + 12) % 12;
export const SECTORS = ['boven', 'rechtsboven', 'rechts', 'rechtsonder', 'onder', 'linksonder', 'links', 'linksboven'];
export const sectorOf = (dx, dy) => Math.round(clockOf(dx, dy) / 1.5) % 8;
export const dirName = (dx, dy) => SECTORS[sectorOf(dx, dy)];
const klok = h => { let r = Math.round(h * 2) / 2; if (r < 0.5) r = 12; const f = Math.floor(r); return `${f === 0 ? 12 : f}${r % 1 ? ':30' : ''} uur`; };

// ---- MantisX pistol correction chart (rechtshandig). Sector = richting van het trefpunt t.o.v. het midden ----
export const PISTOOL = {
  0: [['Pols breekt omhoog / anticiperen op terugslag', 'Houd de polsen vergrendeld en recht; de polshoek blijft in alle fasen van het schot gelijk. Laat het schot een verrassing zijn.']],
  1: [['Heeling / anticiperen op terugslag', 'De hiel van de steunhand duwt het wapen omhoog. Trek het wapen met de steunhand recht naar achteren en houd schietarm en schouder op hun plek.']],
  2: [['Duimen (te veel zijdelingse duimdruk)', 'Gelijke druk op alle contactpunten; de duimen ondersteunen maar duwen niet. Controleer ook of je niet te veel vinger op de trekker hebt.']],
  3: [['Greep wordt strakker tijdens de trekkeraanslag', 'Houd de greepdruk gelijk gedurende de hele aanslag; knijp niet mee met de trekkervinger.']],
  4: [['Naar voren/omlaag duwen, pols breekt omlaag, zakkend hoofd', 'Houd het wapen op zijn plek, leun niet naar voren, houd je polsen vergrendeld en je hoofd omhoog; breng het wapen naar ooghoogte, niet andersom.']],
  5: [['Aan de trekker slaan (slapping)', 'Haal de trekker langzaam, gelijkmatig en recht naar achteren over. Vaak het gevolg van anticiperen op de knal.']],
  6: [['Te weinig vinger op de trekker', 'Plaats het midden van het vingerkussen midden op de trekker en trek recht naar achteren.']],
  7: [['Duwen met de schietarm / geen nazwaai', 'Vergrendel schietarm en schouder; blijf na het afgaan nog even in het richtbeeld (follow-through).']],
};

// ---- Geweer (klokdiagram uit de groepenanalyse; rechtshandig). Klokuur van het trefpunt t.o.v. het midden ----
export const GEWEER = [
  { h: 12, t: 'Steunhand trekt omlaag / geweer niet stevig in de schouder', a: 'Zet het geweer vast in de schouder; steunhand blijft ontspannen, handstop niet te ver naar achteren.' },
  { h: 2, t: 'Voorste deel handpalm drukt vanuit rechts', a: 'Neutraliseer druk op de greep; controleer de palm van de trekkerhand tegen de greep.' },
  { h: 4, t: 'Rukken aan de trekker / trekkerhand trekt naar achteren / elleboog steunarm te ver weg', a: 'Trek de trekker gelijkmatig recht naar achteren, steunhand niet te stijf en kantel het geweer niet naar rechts.' },
  { h: 6, t: 'Steunhand tilt het geweer omhoog / riem te lang / handstop glijdt naar voren', a: 'Controleer de lengte van riem en handstop; adem volledig en gelijkmatig uit en let op de afstand oog-diopter.' },
  { h: 7.5, t: 'Schouder duwt tegen de kolf / geweer naar links gekanteld', a: 'Schrap de schouder rustig tegen de kolf en kantel het geweer niet.' },
  { h: 9, t: 'Geweer vanuit links gedrukt / steunhand trekt naar links / trekkervinger drukt tegen de kolf', a: 'Houd de trekkervinger vrij van de kolf en laat de steunhand neutraal onder het wapen rusten.' },
  { h: 10.5, t: 'Wang drukt vanuit rechts / niet narichten / verkrampen', a: 'Laat de wang ontspannen op de kolf liggen en blijf ontspannen richten tot het schot gebroken is.' },
];

const circ = (a, b) => { const d = Math.abs(a - b) % 12; return Math.min(d, 12 - d); };

/**
 * @param shots  [{x,y}] in kaart-mm (y omlaag)
 * @param o {w:'rifle'|'pistol', dist: m, left: bool}
 */
export function analyse(shots, target, o = {}) {
  const pts = shots.filter(s => Number.isFinite(s.x)).map(s => {
    const l = localOf(target, s.x, s.y);
    return { x: o.left ? -l.x : l.x, y: l.y, s };
  });
  const n = pts.length;
  if (!n) return null;
  const mx = mean(pts.map(p => p.x)), my = mean(pts.map(p => p.y));
  const dists = pts.map(p => Math.hypot(p.x - mx, p.y - my));
  const meanR = mean(dists);
  const off = Math.hypot(mx, my);
  const outl = pts.map((p, i) => ({ i, d: dists[i], p })).filter(q => n >= 5 && q.d > Math.max(2.2 * meanR, meanR + 2 * sd(dists)));
  const sectors = new Array(8).fill(0);
  pts.forEach(p => sectors[sectorOf(p.x, p.y)]++);
  const h = Math.floor(n / 2);
  let trend = null;
  if (n >= 6) {
    const a = pts.slice(0, h), b = pts.slice(n - h);
    trend = { dx: mean(b.map(p => p.x)) - mean(a.map(p => p.x)), dy: mean(b.map(p => p.y)) - mean(a.map(p => p.y)) };
  }
  return { n, mx, my, off, meanR, spreadMm: 2 * meanR, sdx: sd(pts.map(p => p.x)), sdy: sd(pts.map(p => p.y)),
    clock: clockOf(mx, my), dir: dirName(mx, my), sectors, outliers: outl, trend, R: outerR(target), pts, w: o.w, dist: o.dist, left: !!o.left };
}

export function advies(an) {
  if (!an) return [];
  const out = [];
  const L = an.left ? 'Gespiegeld voor linkshandig schieten. ' : '';
  const ref = an.R * 0.06;
  const scheef = an.n >= 5 && an.off > Math.max(ref, an.meanR * 0.5);
  if (scheef) {
    let t = `Je groep ligt gemiddeld ${an.off.toFixed(1)} mm ${an.dir} van het midden (${klok(an.clock)}).`;
    if (an.dist) {
      const v = [];
      if (Math.abs(an.mx) > 0.5) v.push(an.mx > 0 ? 'naar links' : 'naar rechts');
      if (Math.abs(an.my) > 0.5) v.push(an.my > 0 ? 'omhoog' : 'omlaag');
      t += ` Dat is ca. ${MOA(an.off, an.dist).toFixed(1)} MOA op ${an.dist} m: verstel het richtmiddel ${v.join(' en ')}.`;
    }
    t += ' Stel het visier pas bij na een serie van minstens 10 schoten en bouw daarna houding en wangligging opnieuw op.';
    out.push({ soort: 'correctie', titel: 'Groep niet gecentreerd', tekst: L + t });
    if (an.w === 'pistol') {
      for (const [t2, a] of PISTOOL[sectorOf(an.mx, an.my)]) out.push({ soort: 'oorzaak', titel: `Mogelijke oorzaak (${an.dir}): ${t2}`, tekst: a });
    } else {
      const c = GEWEER.map(g => ({ g, d: circ(g.h, an.clock) })).sort((a, b) => a.d - b.d)[0];
      if (c.d < 1.5) out.push({ soort: 'oorzaak', titel: `Mogelijke oorzaak (${klok(an.clock)}): ${c.g.t}`, tekst: c.g.a });
    }
  } else if (an.n >= 5) {
    out.push({ soort: 'goed', titel: 'Groep goed gecentreerd', tekst: 'Het gemiddelde trefpunt zit dicht bij het midden: het visier hoeft niet verzet te worden. Werk aan de spreiding.' });
  }
  if (an.n >= 4) {
    if (an.sdy > 1.6 * an.sdx) out.push({ soort: 'spreiding', titel: 'Verticale spreiding', tekst: 'De spreiding is vooral hoogte. Let op gelijkmatig uitademen (ademstop op dezelfde plek), de afstand oog-diopter, een zakkend hoofd en een constante riemlengte/steun.' });
    else if (an.sdx > 1.6 * an.sdy) out.push({ soort: 'spreiding', titel: 'Horizontale spreiding', tekst: 'De spreiding is vooral zijdelings. Let op een gelijkmatige trekkeraanslag zonder te rukken, een constante wangligging en het wapen niet kantelen.' });
    else if (an.spreadMm > an.R * 0.5) out.push({ soort: 'spreiding', titel: 'Grote ronde groep', tekst: 'Een grote, ronde groep wijst op onrustig of te lang richten. Maak het schot binnen ca. 8 seconden af; zet af en begin opnieuw als het richtbeeld niet rustig is.' });
  }
  if (an.outliers.length) out.push({ soort: 'uitbijter', titel: `${an.outliers.length} uitbijter(s)`, tekst: 'Alleen schoten ver buiten de normale spreiding zijn betekenisvol; jaag niet achter één schot aan. Noteer wat je voelde (haast, trekker, ademhaling) bij die schoten.' });
  if (an.trend && Math.hypot(an.trend.dx, an.trend.dy) > Math.max(ref, an.meanR * 0.8)) {
    out.push({ soort: 'trend', titel: 'Trend in de reeks', tekst: `Het trefpunt schuift gedurende de kaart richting ${dirName(an.trend.dx, an.trend.dy)}. Dat wijst op vermoeidheid, wegzakkende concentratie of een positie die onder spanning verandert. Neem na elke 10 schoten rust.` });
  }
  out.push({ soort: 'tip', titel: 'Algemeen', tekst: an.w === 'pistol'
    ? 'Blijf na het schot in het richtbeeld (nazwaai) en schiet pas als het richtbeeld rustig is. Oefen droog en een constante trekkeraanslag.'
    : 'Neem een natuurlijke aanleg, adem uit tot de natuurlijke ademstop en breek het schot binnen die pauze. Beoordeel het schotbeeld pas na de serie.' });
  return out;
}

export const seriesStats = scores => ({ avg: mean(scores), sd: sd(scores) });

// Mogelijke oorzaken bij een richting (sector 0-7, 0 = boven)
export function oorzaken(an, sec) {
  if (an.w === 'pistol') return (PISTOOL[sec] || []).map(([t, a]) => ({ soort: 'oorzaak', titel: t, tekst: a }));
  const h = sec * 1.5 || 12;
  return GEWEER.map(g => ({ g, d: circ(g.h, h) })).filter(x => x.d <= 1.6).map(x => ({ soort: 'oorzaak', titel: x.g.t, tekst: x.g.a }));
}

/**
 * Analyse over de hele serie (alle kaarten van een discipline).
 * @param cards [{an, total, date}] met an = analyse() van één kaart
 */
export function serieAdvies(cards, all) {
  const out = [];
  const list = cards.filter(c => c.an);
  const n = list.length;
  if (!n) return out;
  const totals = list.map(c => c.total);
  const st = seriesStats(totals);
  out.push({ soort: 'tip', titel: `${n} kaart${n === 1 ? '' : 'en'} in de serie`, tekst: `Gemiddelde ${st.avg.toFixed(1).replace('.', ',')} punten, spreiding tussen kaarten ±${st.sd.toFixed(1).replace('.', ',')}. Beste ${Math.max(...totals)}, laagste ${Math.min(...totals)}.` });
  if (n >= 3) {
    const cnt = new Array(8).fill(0);
    list.forEach(c => { if (c.an.off > Math.max(c.an.R * 0.04, c.an.meanR * 0.4)) cnt[sectorOf(c.an.mx, c.an.my)]++; });
    let best = 0;
    for (let i = 0; i < 8; i++) if (cnt[i] + cnt[(i + 1) % 8] > cnt[best] + cnt[(best + 1) % 8]) best = i;
    const hits = cnt[best] + cnt[(best + 1) % 8], sec = cnt[best] >= cnt[(best + 1) % 8] ? best : (best + 1) % 8;
    if (hits / n >= 0.6) {
      out.push({ soort: 'correctie', titel: `Terugkerende fout: groep ${SECTORS[sec]}`, tekst: `In ${hits} van ${n} kaarten ligt het trefpunt ${SECTORS[best]}/${SECTORS[(best + 1) % 8]} van het midden. Dat is geen toeval maar een systematische afwijking.` + (all && all.dist ? ` Gemiddeld ${all.off.toFixed(1).replace('.', ',')} mm = ca. ${MOA(all.off, all.dist).toFixed(1).replace('.', ',')} MOA op ${all.dist} m: stel het richtmiddel bij of corrigeer de oorzaak.` : '') });
      if (all) out.push(...oorzaken(all, sec));
    } else out.push({ soort: 'goed', titel: 'Geen vaste afwijking', tekst: 'De richting van je groep verschilt van kaart tot kaart. Dat wijst eerder op wisselende techniek dan op een visierfout; verstel het richtmiddel niet.' });
    const sp = list.map(c => c.an.spreadMm);
    const h = Math.floor(n / 2), first = sp.slice(0, h).reduce((a, b) => a + b, 0) / h, last = sp.slice(n - h).reduce((a, b) => a + b, 0) / h;
    if (last < first * 0.85) out.push({ soort: 'goed', titel: 'Groepen worden kleiner', tekst: `De spreiding is gedaald van ${first.toFixed(1).replace('.', ',')} naar ${last.toFixed(1).replace('.', ',')} mm. Ga zo door.` });
    else if (last > first * 1.15) out.push({ soort: 'trend', titel: 'Groepen worden groter', tekst: `De spreiding steeg van ${first.toFixed(1).replace('.', ',')} naar ${last.toFixed(1).replace('.', ',')} mm. Kijk naar vermoeidheid, materiaal en trainingsfrequentie.` });
    const t1 = totals.slice(0, h).reduce((a, b) => a + b, 0) / h, t2 = totals.slice(n - h).reduce((a, b) => a + b, 0) / h;
    if (t2 - t1 >= 1) out.push({ soort: 'goed', titel: 'Scores stijgen', tekst: `Het gemiddelde is gestegen van ${t1.toFixed(1).replace('.', ',')} naar ${t2.toFixed(1).replace('.', ',')}.` });
    else if (t1 - t2 >= 1) out.push({ soort: 'trend', titel: 'Scores dalen', tekst: `Het gemiddelde is gedaald van ${t1.toFixed(1).replace('.', ',')} naar ${t2.toFixed(1).replace('.', ',')}.` });
  }
  if (all) out.push(...advies(all).filter(a => a.soort === 'spreiding' || a.soort === 'tip'));
  return out;
}
